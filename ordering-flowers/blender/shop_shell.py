"""shop_shell.py - the shell of the florist's shop: oak worktable, plaster walls, floor, window, sill.

Everything is own work, built from numbers only (no downloaded geometry), deterministic.

Rebuild from zero (three commands, in this order):
    P=/home/user/of-work/venv/bin/python
    $P textures/shop_tex.py      # textures  -> /home/user/of-work/build/tex/*   (imports the layout below)
    $P blender/shop_shell.py     # this file -> /home/user/of-work/build/shop_shell.glb + shop_shell.blend
    $P blender/shop_light.py all # light bakes, probes, judged renders

This module has two halves.  The first (no bpy) is the LAYOUT: every wooden part is a `Member`, a rounded
cross-section swept along an axis, with its own rectangle in the texture atlas (UV0) and in the lightmap atlas
(UV1).  textures/shop_tex.py paints straight into those rectangles in real metres, so grain, wear, dirt and the
baked relief sit exactly on the edges they belong to.  The second half builds the meshes in Blender.

Conventions: metres, Z up, camera side is -y.  UV v is up (OpenGL normal maps, +Y).  For every surface
dP/du x dP/dv = outward normal, nothing is mirrored.
"""
import sys, os, json, math
import numpy as np

BUILD = '/home/user/of-work/build'
TEX = BUILD + '/tex'

# ------------------------------------------------------------------ room numbers (CONTRACT.md is binding)
TOP_Z, TOP_L, TOP_D, TOP_T = 0.90, 1.90, 0.80, 0.045
WALL_Y, RIGHT_X, LEFT_X, CEIL_Z, FRONT_Y = 0.62, 1.55, -1.75, 3.0, -3.2
OPEN_X, OPEN_Z = (-1.30, -0.15), (1.02, 2.75)
REVEAL = 0.22
SUN_D = np.array([0.78, -0.46, -0.42]); SUN_D = SUN_D / np.linalg.norm(SUN_D)
HERO = np.array([0.45, -0.20, 1.17])

# window joinery (y positions: room face -> outer face).  The frame stands 7-8 cm into the 22 cm wall and the
# masonry outside is splayed away, otherwise the left reveal would throw its shadow on the hero bloom.
FIX_Y = (0.692, 0.752); FIX_W = 0.030            # fixed frame, visible width
LEAF_Y = (0.700, 0.740); GLASS_Y = 0.720
STILE_W, MEET_W, RAIL_B, RAIL_T, BAR_W, GAP = 0.040, 0.032, 0.065, 0.040, 0.022, 0.002
XC = 0.5 * (OPEN_X[0] + OPEN_X[1])
LX = [(OPEN_X[0] + FIX_W + GAP, XC - 0.001), (XC + 0.001, OPEN_X[1] - FIX_W - GAP)]    # leaves in x
LZ = (OPEN_Z[0] + FIX_W + GAP, OPEN_Z[1] - FIX_W - GAP)
PX = [(LX[0][0] + STILE_W, LX[0][1] - MEET_W), (LX[1][0] + MEET_W, LX[1][1] - STILE_W)]  # glass openings in x
_z0, _z1 = LZ[0] + RAIL_B, LZ[1] - RAIL_T
_ph = (_z1 - _z0 - 3 * BAR_W) / 4
PZ = [(_z0 + k * (_ph + BAR_W), _z0 + k * (_ph + BAR_W) + _ph) for k in range(4)]        # 4 rows, from below
SILL_X, SILL_Y, SILL_T = (OPEN_X[0] - 0.045, OPEN_X[1] + 0.045), (WALL_Y - 0.06, 0.70), 0.036

# table boards, front to back: width, height offset, length offsets at both ends
GAPS = [0.0016, 0.0025, 0.0013, 0.0032, 0.0019]
BW = np.array([0.142, 0.128, 0.137, 0.121, 0.146, 0.126]); BW = BW * (TOP_D - sum(GAPS)) / BW.sum()
BDZ = [0.0, -0.0008, 0.0004, -0.0012, 0.0002, -0.0005]
BEND = [(0.0, 0.0), (-0.0012, 0.0008), (0.0006, -0.0016), (-0.0004, 0.0010), (0.0010, -0.0006), (-0.0008, -0.0002)]


# ------------------------------------------------------------------ deterministic noise
def _lat(seed):
    return np.random.default_rng(seed).random((256, 256)).astype(np.float32)
_LC = {}
def vnoise(x, y, seed=0, per=None):
    """smooth value noise in 0..1, lattice step 1, optional integer period (px, py)"""
    if seed not in _LC: _LC[seed] = _lat(seed)
    L = _LC[seed]
    x = np.asarray(x, np.float64); y = np.asarray(y, np.float64)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    px, py = per if per else (256, 256)
    a = L[(yi % py) % 256, (xi % px) % 256]; b = L[(yi % py) % 256, ((xi + 1) % px) % 256]
    c = L[((yi + 1) % py) % 256, (xi % px) % 256]; d = L[((yi + 1) % py) % 256, ((xi + 1) % px) % 256]
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy).astype(np.float32)

def fbm(x, y, seed=0, octaves=4, gain=0.5, per=None):
    s = 0; a = 1; t = 0
    for o in range(octaves):
        k = 2 ** o
        s = s + a * vnoise(np.asarray(x) * k, np.asarray(y) * k, seed + o * 17, (per[0] * k, per[1] * k) if per else None)
        t += a; a *= gain
    return s / t

def smooth(a, b, x):
    t = np.clip((np.asarray(x) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ cross-sections
def round_poly(P, R, segs=3, seam=0, mid=None):
    """clockwise polygon P with corner radii R -> points, normals, arclength; starts/ends in the middle of the
    edge `seam`->`seam+1`.  mid = {edge index: number of extra points on that edge}"""
    P = np.array(P, float); n = len(P); R = np.broadcast_to(np.array(R, float), (n,)); segs = np.broadcast_to(segs, (n,))
    arcs = []
    for i in range(n):
        p, a, b = P[i], P[i - 1], P[(i + 1) % n]
        u = (a - p) / np.linalg.norm(a - p); v = (b - p) / np.linalg.norm(b - p)
        n0 = np.array([u[1], -u[0]]); n0 = -np.array([-u[1], u[0]]); d_in = -u            # travel direction in
        nin = np.array([-d_in[1], d_in[0]]); nout = np.array([-v[1], v[0]])                 # outward (clockwise)
        r = R[i]
        if r <= 0: arcs.append([(p, nin), (p, nout)]); continue
        cosang = np.clip(np.dot(u, v), -1, 1); half = math.acos(cosang) / 2
        t = r / math.tan(half)
        convex = (d_in[0] * v[1] - d_in[1] * v[0]) < 0
        c = p + u * t - nin * r * (1 if convex else -1)
        A0 = math.atan2(*( (p + u * t - c)[::-1])); A1 = math.atan2(*((p + v * t - c)[::-1]))
        dA = (A1 - A0 + math.pi) % (2 * math.pi) - math.pi
        L = []
        for k in range(segs[i] + 1):
            an = A0 + dA * k / segs[i]; q = np.array([math.cos(an), math.sin(an)])
            L.append((c + r * q, q if convex else -q))
        arcs.append(L)
    pts, nrm = [], []
    order = [(seam + 1 + k) % n for k in range(n)]
    e0 = 0.5 * (arcs[seam][-1][0] + arcs[(seam + 1) % n][0][0]); n0 = arcs[seam][-1][1]
    pts.append(e0); nrm.append(n0)
    for j, i in enumerate(order):
        for q, m in arcs[i]: pts.append(q); nrm.append(m)
        k = (mid or {}).get(i, 0)
        if k and j < n - 1:
            a, b = arcs[i][-1][0], arcs[(i + 1) % n][0][0]
            for h in range(1, k + 1): pts.append(a + (b - a) * h / (k + 1)); nrm.append(arcs[i][-1][1])
    pts.append(e0); nrm.append(n0)
    pts, nrm = np.array(pts), np.array(nrm)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    return dict(p=pts, n=nrm, s=s)

def box_profile(w, h, r, segs=3, mid=None):
    """seam in the middle of the bottom edge"""
    return round_poly([(-w / 2, -h / 2), (-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2)], r, segs, seam=3, mid=mid)


class Member:
    """cross-section `prof` in the (A,B) plane, swept along X = A x B, length L, centred on `o`"""
    def __init__(s, name, L, prof, o, X, A, re=0.002, nu=1, caps=(1, 1), lm=1.0, seed=0, kind='', ends=2, rin=None):
        s.name, s.L, s.prof, s.o, s.re, s.lm, s.seed, s.kind, s.caps = name, L, prof, np.array(o, float), re, lm, seed, kind, caps
        s.X = np.array(X, float); s.A = np.array(A, float); s.B = np.cross(s.X, s.A)
        th = np.linspace(math.pi / 2, 0, ends + 1) if re > 0 else np.array([0.0])
        # rings: (u position, inset, tilt, arclength)
        r0 = [(-L / 2 + re * (1 - math.sin(t)) * 1.0, re * (1 - math.cos(t)), -t, 0) for t in th]
        r0 = [(-L / 2 + re * (1 - math.cos(math.pi / 2 - t)), re * (1 - math.cos(t)), -t) for t in th]
        r1 = [(-u, i, -t) for u, i, t in r0[::-1]]
        um = np.linspace(-L / 2 + re, L / 2 - re, nu + 1)[1:-1]
        s.rings = r0 + [(u, 0.0, 0.0) for u in um] + r1
        s.uarc = np.concatenate([[0], np.cumsum([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(s.rings[:-1], s.rings[1:])])])
        if rin is not None: s.rings = [(u, i * min(1, rin / max(re, 1e-9)), t) for u, i, t in s.rings]      # the inset must stay below the corner radius
        s.Lu = s.uarc[-1]; s.S = s.prof['s'][-1]
        s.r0 = s.r1 = None      # atlas rectangles (px): strip x,y ; caps
    def size(s): return s.Lu, s.S
    def capsize(s):
        p = s.prof['p']; return np.ptp(p[:, 0]), np.ptp(p[:, 1])


class Atlas:
    """shelf packer, all strips horizontal; du,dv = density px/m along and across"""
    def __init__(s, W, H, pad): s.W, s.H, s.pad = W, H, pad
    def pack(s, items, aniso=1.0, dmax=1e9):
        """items: list of (key, w_m, h_m, scale) -> dict key -> (x,y,du,dv) with the largest density that fits"""
        def attempt(d):
            du, dv = d, d * aniso; todo = sorted(items, key=lambda i: -i[2] * i[3]); shelves = []; y = s.pad; out = {}
            for k, w, h, c in todo:
                pw, ph = w * du * c, h * dv * c
                if pw + 2 * s.pad > s.W: return None
                for sh in shelves:
                    if sh[2] + pw + s.pad <= s.W and ph <= sh[1] + 0.5:
                        out[k] = (sh[2], sh[0], du * c, dv * c); sh[2] += math.ceil(pw + s.pad); break
                else:
                    if y + ph + s.pad > s.H: return None
                    shelves.append([y, ph, s.pad + math.ceil(pw + s.pad)]); out[k] = (s.pad, y, du * c, dv * c); y += math.ceil(ph + s.pad)
            return out
        lo, hi = 1.0, 20000.0
        for _ in range(40):
            m = 0.5 * (lo + hi)
            if attempt(m) and m <= dmax: lo = m
            else: hi = m
        return attempt(lo), lo


# ------------------------------------------------------------------ the parts
def table_boards():
    M = []; y = -TOP_D / 2
    for i, w in enumerate(BW):
        t = TOP_T; first, last = i == 0, i == len(BW) - 1
        rf, rb = (0.0075 if first else 0.0028), (0.0065 if last else 0.0028)
        hid = 0.0005
        # open profile: front side (bottom->top), top, back side.  Coordinates: A = y, B = z
        P = round_poly([(-w / 2, -t), (-w / 2, 0), (w / 2, 0), (w / 2, -t)], [0.003, rf, rb, 0.003],
                       [2, 6 if first else 3, 6 if last else 3, 2], seam=3, mid={0: 2 if first else 0, 1: 5 if first else 3, 2: 2 if last else 0})
        # drop the underside: start at the front lower edge, end at the back lower edge
        p, n = P['p'][1:-1], P['n'][1:-1]
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        # texture arclength: the invisible lower part of the sides inside a gap is squeezed to 1 mm
        depth = 0.011
        def squeeze(s, z, side):
            return s
        z = p[:, 1]; su = s.copy()
        if not first:
            # insert a point at -depth on the front side
            k = np.argmax(z > -depth); q = np.array([p[k - 1, 0], -depth]); p = np.insert(p, k, q, 0); n = np.insert(n, k, n[k - 1], 0)
        if not last:
            z = p[:, 1]; k = len(z) - np.argmax(z[::-1] > -depth); q = np.array([p[k, 0], -depth]); p = np.insert(p, k, q, 0); n = np.insert(n, k, n[k], 0)
        d = np.linalg.norm(np.diff(p, axis=0), axis=1); mid = 0.5 * (p[1:, 1] + p[:-1, 1])
        for a, side in ((0, not first), (1, not last)):
            if side:
                sel = (mid < -depth + 1e-6) & ((p[1:, 0] < 0) if a == 0 else (p[1:, 0] > 0)); d[sel] *= 0.001 / d[sel].sum()
        prof = dict(p=p, n=n, s=np.concatenate([[0], np.cumsum(d)]))
        L = TOP_L + BEND[i][0] + BEND[i][1]
        m = Member(f'board{i}', L, prof, (0.5 * (BEND[i][1] - BEND[i][0]), y + w / 2, TOP_Z + BDZ[i]), (1, 0, 0), (0, 1, 0), re=0.0045 + 0.0006 * (i % 3),
                   nu=150 if first else 44, seed=i, kind='board', ends=4, rin=0.0026)
        m.y0, m.w = y, w; M.append(m); y += w + (GAPS[i] if not last else 0)
    return M

LEG_X, LEG_Y, LEG = 0.815, 0.305, 0.084
def table_frame():
    M = []; H = TOP_Z - TOP_T
    leg = lambda: box_profile(LEG, LEG, 0.007, 3)
    for i, (sx, sy) in enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)]):
        # seam (A,-B side) is turned to the inside of the table: B points outwards
        A = (-sy, 0, 0) if sy < 0 else (-1, 0, 0)
        A = (1, 0, 0) if sy > 0 else (-1, 0, 0)
        M.append(Member(f'leg{i}', H - 0.0015, leg(), (sx * LEG_X, sy * LEG_Y, H / 2), (0, 0, 1), A, re=0.005, nu=10, seed=10 + i, kind='leg', caps=(0, 0)))
    ah, at, set_ = 0.112, 0.026, 0.007
    za = H - ah / 2 - 0.0005
    La = 2 * LEG_X - LEG + 0.004; Ls = 2 * LEG_Y - LEG + 0.004
    for i, sy in enumerate((-1, 1)):
        M.append(Member(f'apron_long{i}', La, box_profile(at, ah, 0.0025, 2), (0, sy * (LEG_Y + LEG / 2 - set_ - at / 2), za), (1, 0, 0), (0, 1, 0), re=0, nu=16, seed=20 + i, kind='apron', caps=(0, 0)))
    for i, sx in enumerate((-1, 1)):
        M.append(Member(f'apron_short{i}', Ls, box_profile(at, ah, 0.0025, 2), (sx * (LEG_X + LEG / 2 - set_ - at / 2), 0, za), (0, 1, 0), (-1, 0, 0), re=0, nu=6, seed=24 + i, kind='apron', caps=(0, 0)))
    zs = 0.185
    for i, sx in enumerate((-1, 1)):
        M.append(Member(f'rail{i}', Ls, box_profile(0.036, 0.068, 0.005, 3), (sx * LEG_X, 0, zs), (0, 1, 0), (-1, 0, 0), re=0, nu=6, seed=30 + i, kind='rail', caps=(0, 0)))
    Lt = 2 * LEG_X + 0.036 + 2 * 0.045                       # the long stretcher runs through the rails: tusk tenons
    M.append(Member('stretcher', 2 * LEG_X - 0.036 + 0.004, box_profile(0.070, 0.034, 0.005, 3), (0, 0, zs), (1, 0, 0), (0, 1, 0), re=0, nu=14, seed=33, kind='rail', caps=(0, 0)))
    for i, sx in enumerate((-1, 1)):
        M.append(Member(f'tenon{i}', 0.056, box_profile(0.046, 0.024, 0.002, 2), (sx * (LEG_X + 0.018 + 0.026), 0, zs), (1, 0, 0), (0, 1, 0), re=0.002, nu=1, seed=35 + i, kind='tenon', caps=(1, 1)))
        M.append(Member(f'wedge{i}', 0.088, box_profile(0.013, 0.011, 0.0015, 2), (sx * (LEG_X + 0.018 + 0.0085), 0, zs + 0.006), (0, 0, 1), (sx, 0, 0), re=0.0015, nu=1, seed=37 + i, kind='tenon', caps=(1, 1)))
    # draw-bore pegs: two through every leg/apron joint on the outer faces
    k = 0
    for sx in (-1, 1):
        for sy in (-1, 1):
            for dz in (-0.028, 0.026):
                for ax in (0, 1):
                    c = np.array([sx * LEG_X, sy * LEG_Y, za + dz + (0.007 if ax else -0.007)]); d = np.zeros(3); d[1 - ax] = (sy, sx)[ax]
                    c = c + d * (LEG / 2 - 0.004)
                    ang = np.linspace(0, -2 * math.pi, 9); pr = 0.0055
                    pf = dict(p=np.c_[np.cos(ang), np.sin(ang)] * pr, n=np.c_[np.cos(ang), np.sin(ang)], s=np.linspace(0, 2 * math.pi * pr, 9))
                    A = np.array([0, 0, 1.0])
                    M.append(Member(f'peg{k}', 0.0108, pf, c, d, A, re=0.0010, nu=1, seed=40 + k, kind='peg', caps=(0, 1), ends=1)); k += 1
    return M

def _leaf_edge(w_glass_at, sgn):   # helper: moulded edge towards the glass, returns points (a, y) for a = distance from glass edge
    return None

def window_members():
    """all profiles are written as polygons in (a, y) where a runs along +A and y = world y (B = +y for verticals)"""
    M = []; y0, y1 = LEAF_Y; g0, g1 = GLASS_Y - 0.006, GLASS_Y + 0.006
    def poly_v(pts, r, segs=2, seam=0): return round_poly(pts, r, segs, seam)
    zc = lambda a, b: 0.5 * (a + b)
    # --- verticals: X=+z, A=+x, B=+y  (clockwise in (x,y): start low-left -> up)
    def vert(name, x0, x1, z0, z1, ya, yb, left_glass=False, right_glass=False, kind='leaf', r=0.0016, seed=0, nu=4):
        c = 0.5 * (x0 + x1); a0, a1 = x0 - c, x1 - c; bx, bo = 0.010, 0.009
        P = [(a0, ya + 0)]; P = []
        if left_glass: P += [(a0, g0), (a0, g1), (a0 + bo, yb)]
        else: P += [(a0, ya), (a0, yb)]
        if right_glass: P += [(a1 - bo, yb), (a1, g1), (a1, g0), (a1 - bx, ya)]
        else: P += [(a1, yb), (a1, ya)]
        if left_glass: P += [(a0 + bx, ya)]
        P = [(p, q - GLASS_Y) for p, q in P]
        # seam on the outer face (y = yb), never seen from inside
        k = [i for i in range(len(P)) if abs(P[i][1] - (yb - GLASS_Y)) < 1e-9 and abs(P[(i + 1) % len(P)][1] - (yb - GLASS_Y)) < 1e-9][0]
        M.append(Member(name, z1 - z0, poly_v(P, r, 2, k), (c, GLASS_Y, zc(z0, z1)), (0, 0, 1), (1, 0, 0), re=0, nu=nu, seed=seed, kind=kind, caps=(0, 0)))
    # --- horizontals: X=+x, A=+y, B=+z -> clockwise in (y,z)
    def horiz(name, x0, x1, z0, z1, ya, yb, low_glass=False, up_glass=False, kind='leaf', r=0.0016, seed=0, nu=3):
        c = 0.5 * (z0 + z1); b0, b1 = z0 - c, z1 - c; bx, bo = 0.010, 0.009; q = lambda y: y - GLASS_Y
        P = []
        if low_glass: P += [(q(g0), b0), (q(ya), b0 + bx)]
        else: P += [(q(ya), b0)]
        if up_glass: P += [(q(ya), b1 - bx), (q(g0), b1), (q(g1), b1), (q(yb), b1 - bo)]
        else: P += [(q(ya), b1), (q(yb), b1)]
        if low_glass: P += [(q(yb), b0 + bo), (q(g1), b0)]
        else: P += [(q(yb), b0)]
        k = [i for i in range(len(P)) if abs(P[i][0] - q(yb)) < 1e-9 and abs(P[(i + 1) % len(P)][0] - q(yb)) < 1e-9][0]
        M.append(Member(name, x1 - x0, poly_v(P, r, 2, k), (zc(x0, x1), GLASS_Y, c), (1, 0, 0), (0, 1, 0), re=0, nu=nu, seed=seed, kind=kind, caps=(0, 0)))
    emb = 0.016
    vert('fix_l', OPEN_X[0] - emb, OPEN_X[0] + FIX_W, OPEN_Z[0] - 0.01, OPEN_Z[1] + 0.01, *FIX_Y, kind='fixed', r=0.003, seed=1, nu=6)
    vert('fix_r', OPEN_X[1] - FIX_W, OPEN_X[1] + emb, OPEN_Z[0] - 0.01, OPEN_Z[1] + 0.01, *FIX_Y, kind='fixed', r=0.003, seed=2, nu=6)
    horiz('fix_t', OPEN_X[0] + FIX_W - 0.002, OPEN_X[1] - FIX_W + 0.002, OPEN_Z[1] - FIX_W, OPEN_Z[1] + emb, FIX_Y[0] + 0.0004, FIX_Y[1], kind='fixed', r=0.003, seed=3)
    horiz('fix_b', OPEN_X[0] + FIX_W - 0.002, OPEN_X[1] - FIX_W + 0.002, OPEN_Z[0] - emb, OPEN_Z[0] + FIX_W, FIX_Y[0] + 0.0004, FIX_Y[1], kind='fixed', r=0.003, seed=4)
    for l in range(2):
        a, b = LX[l]; pa, pb = PX[l]
        vert(f'stile{l}a', a, pa, LZ[0], LZ[1], y0, y1, right_glass=True, seed=10 + l, nu=6)
        vert(f'stile{l}b', pb, b, LZ[0], LZ[1], y0, y1, left_glass=True, seed=12 + l, nu=6)
        e = 0.009                                                      # rails run into the moulding of the stiles
        horiz(f'rail{l}b', pa - e, pb + e, LZ[0], PZ[0][0], y0 + 0.0003, y1, up_glass=True, seed=14 + l)
        horiz(f'rail{l}t', pa - e, pb + e, PZ[3][1], LZ[1], y0 + 0.0003, y1, low_glass=True, seed=16 + l)
        for k in range(3):
            horiz(f'bar{l}{k}', pa - e, pb + e, PZ[k][1], PZ[k + 1][0], y0 + 0.0003, y1 - 0.0003, True, True, kind='bar', r=0.0012, seed=18 + 3 * l + k)
    # cover strip on the meeting stiles (half round)
    w, d = 0.026, 0.009; P = [(-w / 2, d / 2), (-w / 2 + 0.001, -d / 2 + 0.003), (-w / 2 + 0.006, -d / 2), (w / 2 - 0.006, -d / 2), (w / 2 - 0.001, -d / 2 + 0.003), (w / 2, d / 2)][::1]
    P = [(-w / 2, d / 2), (w / 2, d / 2), (w / 2 - 0.001, -d / 2 + 0.003), (w / 2 - 0.006, -d / 2), (-w / 2 + 0.006, -d / 2), (-w / 2 + 0.001, -d / 2 + 0.003)]
    M.append(Member('cover', LZ[1] - LZ[0] - 0.006, round_poly(P, [0, 0, 0.0012, 0.003, 0.003, 0.0012], [1, 1, 2, 2, 2, 2], 0), (XC, y0 - d / 2 + 0.0005, zc(*LZ)), (0, 0, 1), (1, 0, 0), re=0.002, nu=6, seed=30, kind='leaf', caps=(1, 1)))
    # hinges (painted over), pin barrels at the room side
    def disc(r, n): an = np.linspace(math.pi / 2, math.pi / 2 - 2 * math.pi, n + 1); q = np.c_[np.cos(an), np.sin(an)]; return dict(p=q * r, n=q, s=np.linspace(0, 2 * math.pi * r, n + 1))
    k = 0
    for x in (LX[0][0] - 0.001, LX[1][1] + 0.001):
        for z in (1.27, 1.885, 2.50):
            M.append(Member(f'hinge{k}', 0.074, disc(0.0056, 10), (x, FIX_Y[0] - 0.0005, z), (0, 0, 1), (1, 0, 0), re=0.0018, nu=2, seed=40 + k, kind='hinge', caps=(1, 1))); k += 1
    # handle: iron plate, spindle, lever
    hz, hy = 1.80, y0 - 0.009; hx = XC
    M.append(Member('h_plate', 0.104, box_profile(0.021, 0.004, 0.0015, 2), (hx, hy - 0.0015, hz), (0, 0, 1), (-1, 0, 0), re=0.0015, nu=1, seed=50, kind='metal', caps=(1, 1)))
    M.append(Member('h_neck', 0.030, disc(0.0075, 12), (hx, hy - 0.017, hz + 0.012), (0, -1, 0), (1, 0, 0), re=0.002, nu=1, seed=51, kind='metal', caps=(0, 1)))
    lv = Member('h_lever', 0.098, disc(0.0062, 12), (hx + 0.0, hy - 0.030, hz - 0.030), (0, 0, 1), (1, 0, 0), re=0.004, nu=10, seed=52, kind='metal', caps=(1, 1), ends=3)
    lv.bend = True; M.append(lv)
    return M

def sill_member():
    w = SILL_Y[1] - SILL_Y[0]; t = SILL_T
    P = round_poly([(-w / 2, -t / 2), (-w / 2, t / 2), (w / 2, t / 2), (w / 2, -t / 2)], [0.004, 0.009, 0.001, 0.001], [3, 6, 1, 1], seam=2, mid={1: 4, 0: 1})
    m = Member('sill', SILL_X[1] - SILL_X[0], P, (0.5 * sum(SILL_X), 0.5 * sum(SILL_Y), OPEN_Z[0] - t / 2), (1, 0, 0), (0, 1, 0), re=0.005, nu=60, seed=3, kind='sill', caps=(1, 1), ends=3, rin=0.0035)
    return [m]


def pack_uv0():
    """-> members and their rectangles, texture atlases (V up, origin bottom left, pixels)"""
    out = {}
    B = table_boards()
    it = [((m.name, 's'), m.Lu, m.S, 1) for m in B] + [((m.name, c), *m.capsize(), 1) for m in B for c in ('c0', 'c1')]
    # the grain runs along u: detail across the board is much finer than along it, so v gets 1.75x the density
    r, d = Atlas(2048, 2048, 7).pack(it, aniso=1.0, dmax=(2048 - 14) / max(m.Lu for m in B))
    lo, hi = 1.0, 3.0
    for _ in range(30):
        a = 0.5 * (lo + hi); q, dd = Atlas(2048, 2048, 7).pack(it, aniso=a, dmax=d)
        if q and dd > d * 0.9999: lo = a; r = q
        else: hi = a
    out['oak_top'] = (B, r, 2048, 2048)
    F = table_frame()
    it = [((m.name, 's'), m.Lu, m.S, 1) for m in F] + [((m.name, c), *m.capsize(), 1) for m in F for i, c in enumerate(('c0', 'c1')) if m.caps[i]]
    it += [(('under', 's'), 0.20, 0.03, 1)]
    r, d = Atlas(1024, 1024, 4).pack(it, aniso=1.7); out['oak_frame'] = (F, r, 1024, 1024)
    W = window_members()
    it = [((m.name, 's'), m.Lu, m.S, 1) for m in W] + [((m.name, c), *m.capsize(), 1) for m in W for i, c in enumerate(('c0', 'c1')) if m.caps[i]]
    r, d = Atlas(1024, 1024, 4).pack(it, aniso=1.0); out['window_paint'] = (W, r, 1024, 1024)
    S = sill_member()
    it = [((m.name, 's'), m.Lu, m.S, 1) for m in S] + [((m.name, c), *m.capsize(), 1) for m in S for c in ('c0', 'c1')]
    r, d = Atlas(1024, 512, 6).pack(it, aniso=1.0); 
    lo, hi = 1.0, 3.0
    for _ in range(30):
        a = 0.5 * (lo + hi); q, dd = Atlas(1024, 512, 6).pack(it, aniso=a, dmax=d)
        if q and dd > d * 0.9999: lo = a; r = q
        else: hi = a
    out['sill'] = (S, r, 1024, 512)
    return out


# ================================================================== second half: Blender
class MB:
    """mesh collector: vertices carry position, normal, uv0, uv1, colour"""
    def __init__(s, name): s.name = name; s.P, s.N, s.U0, s.U1, s.C, s.F = [], [], [], [], [], []; s.n = 0
    def grid(s, P, N, U0, U1, C=None):
        """[a,b,k] arrays; faces are wound so that d/db x d/da = outward for (a = ring, b = profile)"""
        a, b = P.shape[:2]; base = s.n
        C = np.ones((a, b, 3)) if C is None else C
        for L, x in ((s.P, P), (s.N, N), (s.U0, U0), (s.U1, U1), (s.C, C)): L.append(np.asarray(x, float).reshape(a * b, -1))
        i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); v = base + i * b + j
        F = np.stack([v, v + b, v + b + 1, v + 1], -1).reshape(-1, 4); s.F += F.tolist(); s.n += a * b
        return base
    def ngon(s, P, N, U0, U1, C=None):
        n = len(P); C = np.ones((n, 3)) if C is None else C
        for L, x in ((s.P, P), (s.N, N), (s.U0, U0), (s.U1, U1), (s.C, C)): L.append(np.asarray(x, float).reshape(n, -1))
        s.F.append(list(range(s.n, s.n + n))); s.n += n
    def build(s, bpy, mat, coll):
        P, N, U0, U1, C = [np.concatenate(x) for x in (s.P, s.N, s.U0, s.U1, s.C)]
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        _, ix, inv = np.unique(np.round(np.c_[P, N, U0, U1, C], 6), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P, N, U0, U1, C = P[ix], N[ix], U0[ix], U1[ix], C[ix]
        fs = [[q for k, q in enumerate(f) if q != f[k - 1]] for f in ([int(inv[v]) for v in f] for f in s.F)]
        # make winding agree with the normals; drop degenerate faces
        F = []
        for f in fs:
            if len(f) < 3: continue
            q = P[f]; a = np.zeros(3)
            for i in range(1, len(f) - 1): a += np.cross(q[i] - q[0], q[i + 1] - q[0])
            if np.linalg.norm(a) < 1e-12: continue
            f = f if a @ N[f].mean(0) > 0 else f[::-1]
            F += [[f[0], f[i], f[i + 1]] for i in range(1, len(f) - 1)]
        me = bpy.data.meshes.new(s.name); me.from_pydata(P.tolist(), [], F); me.update()
        li = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
        for nm, U in (('UV0', U0), ('UV1', U1)):
            l = me.uv_layers.new(name=nm); l.data.foreach_set('uv', U[li].astype(np.float32).ravel())
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel())
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices(N.tolist())
        me.materials.append(mat); me.uv_layers.active_index = 0
        o = bpy.data.objects.new(s.name, me); coll.objects.link(o); return o


def member_mesh(mb, m, rects, size, rects1, size1, disp=None, colfn=None, posfn=None, uv1fn=None):
    """sweep one Member into the collector"""
    W, H = size; x, y, du, dv = rects[(m.name, 's')]; p, n, s = m.prof['p'], m.prof['n'], m.prof['s']; R, K = len(m.rings), len(s)
    P = np.zeros((R, K, 3)); N = np.zeros((R, K, 3)); U0 = np.zeros((R, K, 2)); U1 = np.zeros((R, K, 2))
    own1 = rects1 is not None and uv1fn is None
    if own1: x1, y1, du1, dv1 = rects1[(m.name, 's')]
    for r, (u, ins, t) in enumerate(m.rings):
        q = p - n * ins
        P[r] = m.o + u * m.X + q[:, :1] * m.A + q[:, 1:] * m.B
        nn = n[:, :1] * m.A + n[:, 1:] * m.B; N[r] = math.cos(t) * nn + math.sin(t) * m.X
        U0[r, :, 0] = (x + m.uarc[r] * du) / W; U0[r, :, 1] = (y + s * dv) / H
        if own1: U1[r, :, 0] = (x1 + m.uarc[r] * du1) / size1[0]; U1[r, :, 1] = (y1 + s * dv1) / size1[1]
    if disp is not None: P = P + N * disp(m, P)[..., None]
    if posfn is not None: P = posfn(m, P)
    if uv1fn is not None: U1 = uv1fn(m, P, U1)
    C = colfn(m, P, N) if colfn else None
    mb.grid(P, N, U0, U1, C)
    for e, on in enumerate(m.caps):
        if not on: continue
        k = 0 if e == 0 else -1; sg = -1 if e == 0 else 1
        cx, cy, cu, cv = rects[(m.name, f'c{e}')]; a = p[:, 0] * sg; b = p[:, 1]; qa = a - a.min(); qb = b - b.min()
        Uc = np.c_[(cx + qa * cu) / W, (cy + qb * cv) / H]; pts = P[k]; nn = np.tile(sg * m.X, (K, 1))
        if rects1 is not None:
            cx, cy, cu, cv = rects1[(m.name, f'c{e}')]; Uc1 = np.c_[(cx + qa * cu) / size1[0], (cy + qb * cv) / size1[1]]
        else: Uc1 = np.zeros_like(Uc)
        closed = np.linalg.norm(p[0] - p[-1]) < 1e-9; sl = slice(0, K - 1 if closed else K)
        cc = None if C is None else C[k][sl]
        mb.ngon(pts[sl], nn[sl], Uc[sl], Uc1[sl], cc)


def merge_normals(P, F):
    """area weighted normals, vertices on the same place share one normal"""
    key = np.round(P / 1e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    acc = np.zeros((inv.max() + 1, 3))
    for f in F:
        q = P[f]; a = np.cross(q[1] - q[0], q[2] - q[0]) + np.cross(q[2] - q[0], q[3] - q[0])
        for v in f: acc[inv[v]] += a
    n = acc / np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-12); return n[inv]


RCOVE = 0.028; TILE = 2.0; FTILE = 2.4
def wall_wobble(t, z):
    """hand-laid plaster: metres of relief towards the room"""
    return 0.0060 * (fbm(t / 0.95, z / 0.80, 501, 2) - 0.5) + 0.0026 * (fbm(t / 0.33 + 7, z / 0.27, 502, 2) - 0.5)

def wall_sheet():
    """one continuous plaster sheet: left wall - cove - back wall with the opening - cove - right wall.
    returns arrays for quads: pos, uv0, uv1-key/local coordinates, colour"""
    r = RCOVE; l_len = (WALL_Y - r) - FRONT_Y; arc = r * math.pi / 2; b_len = RIGHT_X - LEFT_X - 2 * r
    T1 = l_len; T2 = T1 + arc; T3 = T2 + b_len; T4 = T3 + arc; T5 = T4 + l_len
    def plan(t):
        if t <= T1: return (LEFT_X, FRONT_Y + t), (1, 0)
        if t < T2: a = (t - T1) / r; return (LEFT_X + r - r * math.cos(a), WALL_Y - r + r * math.sin(a)), (math.cos(a), -math.sin(a))
        if t <= T3: return (LEFT_X + r + (t - T2), WALL_Y), (0, -1)
        if t < T4: a = (t - T3) / r; return (RIGHT_X - r + r * math.sin(a), WALL_Y - r + r * math.cos(a)), (-math.sin(a), -math.cos(a))
        return (RIGHT_X, WALL_Y - r - (t - T4)), (-1, 0)
    lip = 0.018; tx = lambda x: T2 + (x - LEFT_X - r)
    hx0, hx1, hz0, hz1 = tx(OPEN_X[0] - lip), tx(OPEN_X[1] + lip), OPEN_Z[0] - 0.012 - lip, OPEN_Z[1] + lip
    ln = lambda a, b, d: list(np.linspace(a, b, max(1, round((b - a) / d)) + 1))
    side = [T1 - x for x in (0, .05, .13, .25, .42, .65, .95, 1.35, 1.9, 2.6, 3.2)] + [0]
    ts = sorted(set(np.round(side + [T1 + arc * k / 4 for k in range(5)] + ln(T2, hx0, .07) + ln(hx0, hx1, .064) + ln(hx1, T3, .068) + [T3 + arc * k / 4 for k in range(5)]
                             + [T4 + (T1 - x) for x in side], 6)))
    zs = sorted(set(np.round([0, .045, .078, .084, .0885, .091, .098, .14] + ln(.2, .86, .075) + ln(.86, hz0, .07) + ln(hz0, hz1, .066) + ln(hz1, CEIL_Z, .08), 6)))
    ts, zs = np.array(ts), np.array(zs)
    def skirting(z): return 0.0085 * (1 - smooth(0.0835, 0.0912, z))
    def pos(t, z, push=0):
        (x, y), n = plan(t); d = wall_wobble(t, z) * smooth(0.0, 0.1, z) * (1 - smooth(2.9, 3.0, z)) + skirting(z) + push
        return np.array([x + n[0] * d, y + n[1] * d, z])
    return dict(T=(T1, T2, T3, T4, T5), ts=ts, zs=zs, hole=(hx0, hx1, hz0, hz1), pos=pos, lip=lip, tx=tx)


def build():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; coll = bpy.data.collections.new('shop_shell'); sc.collection.children.link(coll)
    PK = pack_uv0(); hz = np.load(TEX + '/_table_height.npz')
    # ------------------------------------------------ lightmap atlases (UV1)
    LM = 1024; pad = 5
    B, rB = PK['oak_top'][0], PK['oak_top'][1]; F, rF = PK['oak_frame'][0], PK['oak_frame'][1]
    # table atlas: the whole top is one planar island (gaps are bridged, no seams between the boards), front and
    # back faces continue it by arclength, the end faces and the frame have their own islands
    side = TOP_T + 0.004; plate = (TOP_L + 0.01, TOP_D + 2 * side)
    it = [(('plate', 's'), *plate, 1.0)] + [((m.name, c), *m.capsize(), 0.8) for m in B for c in ('c0', 'c1')]
    it += [((m.name, 's'), m.Lu, m.S, 0.72 if m.kind in ('leg', 'apron', 'rail') else 0.6) for m in F] + [((m.name, c), *m.capsize(), 0.6) for m in F for i, c in enumerate(('c0', 'c1')) if m.caps[i]]
    it += [(('under', 's'), TOP_L - .02, TOP_D - .02, 0.12)]
    r1T, dT = Atlas(LM, LM, pad).pack(it); print('table lightmap px/m', round(dT))
    W, rW = PK['window_paint'][0], PK['window_paint'][1]; S, rS = PK['sill'][0], PK['sill'][1]
    ws = wall_sheet(); T1, T2, T3, T4, T5 = ws['T']; tm1, tm2 = 0.5 * (T1 + T2), 0.5 * (T3 + T4)
    it = [(('back', 's'), tm2 - tm1, CEIL_Z, 1.0), (('left', 's'), tm1, CEIL_Z, 0.42), (('right', 's'), T5 - tm2, CEIL_Z, 0.55),
          (('ceil', 's'), RIGHT_X - LEFT_X, WALL_Y - FRONT_Y, 0.36), (('floor', 's'), RIGHT_X - LEFT_X, WALL_Y - FRONT_Y, 0.55)]
    it += [((k, 's'), 1.95, 0.17, 1.0) for k in ('rev_l', 'rev_t', 'rev_r')]
    it += [((m.name, 's'), m.Lu, m.S, 1.5 if m.kind in ('leaf', 'bar', 'fixed') else 1.0) for m in W] + [((m.name, c), *m.capsize(), 1.0) for m in W for i, c in enumerate(('c0', 'c1')) if m.caps[i]]
    it += [((m.name, 's'), m.Lu, m.S, 1.7) for m in S] + [((m.name, c), *m.capsize(), 1.0) for m in S for c in ('c0', 'c1')]
    r1R, dR = Atlas(LM, LM, pad).pack(it); print('room lightmap px/m (back wall)', round(dR))

    # ------------------------------------------------ materials
    def mat(name, base, orm=True, flat=False):
        m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        def img(suf, cs):
            i = bpy.data.images.load(f'{TEX}/{base}_{suf}.png', check_existing=True); i.colorspace_settings.name = cs
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = i; t.name = suf
            uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV0'; nt.links.new(uv.outputs[0], t.inputs[0]); return t
        c = img('color', 'sRGB'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        nt.links.new(c.outputs[0], mx.inputs[6]); nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        o = img('orm', 'Non-Color'); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(o.outputs[0], sp.inputs[0])
        nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
        n = img('normal', 'Non-Color'); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'UV0'; nt.links.new(n.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal'])
        # occlusion for the glTF exporter
        g = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        if not g.interface.items_tree: g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = g; nt.links.new(sp.outputs[0], gn.inputs[0])
        return m
    mt = {k: mat(k, k) for k in ('oak_top', 'oak_frame', 'plaster', 'floor', 'window_paint', 'sill')}

    # ------------------------------------------------ table top
    mb = MB('table_top'); hmaps = hz['low']; px = hz['shape']
    def disp(m, P):
        """baked low-frequency relief (dents, worn edges) lifted into the real vertices"""
        x, y, du, dv = rB[(m.name, 's')]; U = np.array(m.uarc) * du + x; V = m.prof['s'] * dv + y
        import cv2
        u, v = np.meshgrid(U, V, indexing='ij'); return cv2.remap(hmaps, (u - .5).astype(np.float32), (v - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    def corner(m, P):
        """plan rounding of the four outer corners (worn, radius ~11 mm) and slightly wandering board edges"""
        i = int(m.name[-1]); d = None
        if i == 0: d = P[..., 1] + TOP_D / 2
        if i == len(B) - 1: d = TOP_D / 2 - P[..., 1]
        x = P[..., 0].copy()
        if d is not None:
            for sg, R in ((-1, 0.010 if i else 0.012), (1, 0.013 if i == 0 else 0.009)):
                e = np.clip(R - np.clip(d, 0, R), 0, R); cut = R - np.sqrt(np.maximum(R * R - e * e, 0)); w = smooth(TOP_L / 2 - 0.03, TOP_L / 2 - 0.004, x * sg); x = x - sg * cut * w
        P = P.copy(); P[..., 0] = x
        yc = m.o[1]; edge = np.clip(np.abs(P[..., 1] - yc) / (m.w / 2), 0, 1) ** 6 * np.sign(P[..., 1] - yc)
        P[..., 1] += edge * 0.0009 * (vnoise(P[..., 0] / 0.13 + 3 * i, 0 * x + np.where(edge > 0, 5.5, 1.5) + i, 77) - 0.62)
        return P
    x1, y1, du1, dv1 = r1T[('plate', 's')]
    def uv1(m, P, U1):
        s = m.prof['s']; base = m.prof['p']; i = int(m.name[-1]); y = np.broadcast_to(m.o[1] + base[:, 0], P.shape[:2]).copy()
        # outer faces: continue by arclength
        if i == 0:
            k = np.argmax(m.prof['n'][:, 1] > 0.999); y = np.broadcast_to((m.o[1] + base[k, 0]) - (s[k] - s), P.shape[:2]).copy()
        if i == len(B) - 1:
            k = len(s) - 1 - np.argmax(m.prof['n'][::-1, 1] > 0.999); y = np.broadcast_to(np.where(np.arange(len(s)) > k, (m.o[1] + base[k, 0]) + (s - s[k]), m.o[1] + base[:, 0]), P.shape[:2]).copy()
        u = (np.array(m.uarc) - m.Lu / 2 + m.o[0])[:, None] + TOP_L / 2 + 0.005
        return np.stack([(x1 + np.broadcast_to(u, y.shape) * du1) / LM, (y1 + (y + TOP_D / 2 + side) * dv1) / LM], -1)
    for m in B: member_mesh(mb, m, rB, (2048, 2048), r1T, (LM, LM), disp=disp, posfn=corner, uv1fn=uv1)
    o_top = mb.build(bpy, mt['oak_top'], coll)

    # ------------------------------------------------ table frame
    mb = MB('table_frame')
    for m in F: member_mesh(mb, m, rF, (1024, 1024), r1T, (LM, LM))
    x, y, du, dv = rF[('under', 's')]; x1, y1, du1, dv1 = r1T[('under', 's')]; a, b = TOP_L / 2 - .01, TOP_D / 2 - .01
    Q = np.array([[-a, -b], [-a, b], [a, b], [a, -b]]); uq = np.array([[0, 0], [0, 1], [1, 1], [1, 0]], float)
    mb.ngon(np.c_[Q, np.full(4, TOP_Z - TOP_T + 0.0005)], np.tile([0, 0, -1.0], (4, 1)), (np.array([x, y]) + uq * [0.2 * du, 0.03 * dv]) / 1024, (np.array([x1, y1]) + uq * [2 * a * du1, 2 * b * dv1]) / LM, np.full((4, 3), .8))
    o_frame = mb.build(bpy, mt['oak_frame'], coll)

    # ------------------------------------------------ walls
    mb = MB('walls'); ts, zs, pos = ws['ts'], ws['zs'], ws['pos']; hx0, hx1, hz0, hz1 = ws['hole']
    G = np.array([[pos(t, z) for z in zs] for t in ts]); quads, UV0, UV1, POS = [], [], [], []
    def isl(t):
        if t < tm1: return 'left', 0.0
        if t < tm2: return 'back', tm1
        return 'right', tm2
    def u1(name, a, b): x, y, du, dv = r1R[(name, 's')]; return ((x + a * du) / LM, (y + b * dv) / LM)
    for i in range(len(ts) - 1):
        nm, t0 = isl(0.5 * (ts[i] + ts[i + 1]))
        for j in range(len(zs) - 1):
            if ts[i] > hx0 - 1e-5 and ts[i + 1] < hx1 + 1e-5 and zs[j] > hz0 - 1e-5 and zs[j + 1] < hz1 + 1e-5: continue
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                POS.append(G[a, b]); UV0.append((ts[a] / TILE, zs[b] / TILE)); UV1.append(u1(nm, ts[a] - t0, zs[b]))
    # lips and reveals: rings go from the wall plane round the soft edge into the opening
    ti = [k for k in range(len(ts)) if hx0 - 1e-5 < ts[k] < hx1 + 1e-5]; zi = [k for k in range(len(zs)) if hz0 - 1e-5 < zs[k] < hz1 + 1e-5]
    loops = {'rev_l': [(ti[0], k) for k in zi], 'rev_t': [(k, zi[-1]) for k in ti], 'rev_r': [(ti[-1], k) for k in zi[::-1]], 'rev_b': [(k, zi[0]) for k in ti[::-1]]}
    lip = ws['lip']; ring = [(lip * (1 - math.cos(a)), lip * math.sin(a)) for a in np.linspace(0, math.pi / 2, 6)][0:]
    # (inset into the opening, depth into the wall)
    ring = [(lip * math.sin(a), lip * (1 - math.cos(a))) for a in np.linspace(0, math.pi / 2, 6)] + [(lip, 0.034), (lip, 0.052), (lip, 0.074), (lip, 0.105), (lip, 0.14)]
    arcl = np.concatenate([[0], np.cumsum([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(ring[:-1], ring[1:])])])
    def ringpt(a, b, k):
        P = G[a, b].copy(); ins, dep = ring[k]; dx = ins if a == ti[0] else (-ins if a == ti[-1] else 0); dz = ins if b == zi[0] else (-ins if b == zi[-1] else 0)
        w = smooth(0, lip, dep); t, z = ts[a], zs[b]
        # the hand-made edge wanders by 2-3 mm; the reveal straightens towards the frame
        e = 0.0058 * (fbm(t / .16 + dep * 9, z / .16, 510, 3) - 0.5) * smooth(0, 0.006, ins) * (1 - 0.5 * smooth(0.02, 0.07, dep))
        P[0] += dx + np.sign(dx) * e; P[2] += dz + np.sign(dz) * e
        P[1] = P[1] * (1 - w) + (WALL_Y) * w + dep; return P
    for nm, lp in loops.items():
        RP = np.array([[ringpt(a, b, k) for k in range(len(ring))] for a, b in lp]); along = np.array([zs[b] if nm in ('rev_l', 'rev_r') else ts[a] for a, b in lp]); q0 = along.min()
        L = 1.95; sc_ = 1.0
        for i in range(len(lp) - 1):
            for k in range(len(ring) - 1):
                for a, b in ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)):
                    POS.append(RP[a, b])
                    if nm in ('rev_l', 'rev_r'): sg = 1 if nm == 'rev_l' else -1; UV0.append(((ts[lp[a][0]] + sg * arcl[b]) / TILE, along[a] / TILE)); uv = (along[a] - q0, arcl[b])
                    else: sg = -1 if nm == 'rev_t' else 1; UV0.append((along[a] / TILE, (zs[lp[a][1]] + sg * arcl[b]) / TILE)); uv = (along[a] - q0, arcl[b])
                    UV1.append(u1(nm, uv[0], uv[1]) if nm != 'rev_b' else (0.0005, 0.0005))
    # ceiling
    gx, gy = np.linspace(LEFT_X, RIGHT_X, 10), np.linspace(FRONT_Y, WALL_Y, 11)
    for i in range(9):
        for j in range(10):
            for a, b in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)):
                e = 0 if a in (0, 9) or b in (0, 10) else 0.012 * (vnoise(gx[a] * 1.3, gy[b] * 1.3 + 40, 520) - .5)
                POS.append((gx[a], gy[b], CEIL_Z + e)); UV0.append((gx[a] / TILE, -gy[b] / TILE)); UV1.append(u1('ceil', gx[a] - LEFT_X, WALL_Y - gy[b]))
    POS = np.array(POS); FQ = np.arange(len(POS)).reshape(-1, 4)
    # orient quads towards the room
    ctr = POS[FQ].mean(1); nr = np.cross(POS[FQ[:, 1]] - POS[FQ[:, 0]], POS[FQ[:, 3]] - POS[FQ[:, 0]]) + np.cross(POS[FQ[:, 3]] - POS[FQ[:, 2]], POS[FQ[:, 1]] - POS[FQ[:, 2]])
    room = np.where((ctr[:, 1] > WALL_Y + 0.004)[:, None], np.array([[XC, 0.68, 1.9]]), np.array([[0, -1.2, 1.5]])); fl = np.einsum('ij,ij->i', nr, room - ctr) < 0
    FQ[fl] = FQ[fl][:, ::-1]; Nw = merge_normals(POS, FQ)
    mb.P, mb.N, mb.U0, mb.U1, mb.F, mb.n = [POS], [Nw], [np.array(UV0)], [np.array(UV1)], FQ.tolist(), len(POS)
    # macro tone of old limewash: soft clouds, a cooler damp zone low down, grime over the skirting and under the
    # sill, soot-soft corners; breaks the 2 m repeat of the plaster tile
    x, y, z = POS.T; t = np.array(UV0)[:, 0] * TILE
    v = .975 + 0.085 * (fbm(t / .75, z / .62, 530, 3) - .5) + 0.050 * (fbm(t / .22 + 9, z / .3, 531, 2) - .5)
    v *= 1 - 0.10 * (1 - smooth(0.02, 0.45, z)) * (0.5 + fbm(t / .3, z / .3, 532, 2) * .8); v *= 1 - 0.16 * (1 - smooth(0.0, 0.10, z))
    under = np.exp(-((z - 0.90) / 0.10) ** 2) * smooth(OPEN_X[0] - .1, OPEN_X[0] + .1, x) * (1 - smooth(OPEN_X[1] - .1, OPEN_X[1] + .1, x)) * (y > .5)
    v *= 1 - 0.07 * under * fbm(x / .07, z / .5, 533, 2) * 1.6
    warm = fbm(t / .9 + 4, z / .7 + 2, 534, 2) - .5
    mb.C = [np.clip(np.stack([v * (1 + .012 * warm), v, v * (1 - .035 * warm - 0.03 * (1 - smooth(0.05, 0.6, z)))], 1), 0, 1)]
    o_walls = mb.build(bpy, mt['plaster'], coll)

    # ------------------------------------------------ floor
    mb = MB('floor'); gx, gy = np.linspace(LEFT_X - .03, RIGHT_X + .03, 12), np.linspace(FRONT_Y - .03, WALL_Y + .03, 13); P = np.array([[(a, b, 0.0) for b in gy] for a in gx]); x1, y1, du1, dv1 = r1R[('floor', 's')]
    u0 = P[..., :2] / FTILE + [0.13, 0.31]; U1 = (np.stack([x1 + np.clip(P[..., 0] - LEFT_X, 0, RIGHT_X - LEFT_X) * du1, y1 + np.clip(P[..., 1] - FRONT_Y, 0, WALL_Y - FRONT_Y) * dv1], -1)) / LM
    X, Y = P[..., 0], P[..., 1]; c = 1 + .10 * (fbm(X / .8, Y / .8, 540, 2) - .5); c *= 1 - .28 * np.exp(-(WALL_Y - Y) / .10) - .15 * np.exp(-(X - LEFT_X) / .1) - .15 * np.exp(-(RIGHT_X - X) / .1)
    mb.grid(P, np.tile([0, 0, 1.0], (*P.shape[:2], 1)), u0, U1, np.clip(np.repeat(c[..., None], 3, -1), 0, 1)); o_floor = mb.build(bpy, mt['floor'], coll)

    # ------------------------------------------------ window
    mb = MB('window_frame')
    def lever(m, P):
        if not getattr(m, 'bend', False): return P
        P = P.copy(); u = (P[..., 2] - m.o[2]) / m.L; c = m.o; w = 1.0 + 0.35 * smooth(-.1, -.5, u) - 0.12 * smooth(.1, .5, u)
        P[..., 0] = c[0] + (P[..., 0] - c[0]) * w; P[..., 1] = c[1] + (P[..., 1] - c[1]) * w * 0.8 - 0.010 * smooth(0.25, -0.5, u) ** 1.5; return P
    for m in W: member_mesh(mb, m, rW, (1024, 1024), r1R, (LM, LM), posfn=lever)
    o_win = mb.build(bpy, mt['window_paint'], coll)
    mb = MB('sill')
    hs = hz['sill_low']
    def sdisp(m, P):
        import cv2
        x, y, du, dv = rS[(m.name, 's')]; u, v = np.meshgrid(np.array(m.uarc) * du + x, m.prof['s'] * dv + y, indexing='ij'); return cv2.remap(hs, (u - .5).astype(np.float32), (v - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    for m in S: member_mesh(mb, m, rS, (1024, 512), r1R, (LM, LM), disp=sdisp)
    o_sill = mb.build(bpy, mt['sill'], coll)
    objs = [o_top, o_frame, o_walls, o_floor, o_win, o_sill]
    tot = 0
    for o in objs:
        n = sum(len(p.vertices) - 2 for p in o.data.polygons); tot += n; print(f'{o.name:14s} {n:6d} tris {len(o.data.vertices):6d} verts')
    print('total', tot, 'tris')
    json.dump(dict(table={k[0] + ':' + k[1]: v for k, v in r1T.items()}, room={k[0] + ':' + k[1]: v for k, v in r1R.items()}, size=LM, note='UV1 islands: x,y (px from bottom left), density px/m along and across'), open(BUILD + '/shop_uv1.json', 'w'))
    return bpy, objs


def gobo():
    """window_gobo.json: exact glass openings and what the contract sun really gets through"""
    dx, dz = SUN_D[0] / SUN_D[1], SUN_D[2] / SUN_D[1]          # change of x,z per metre of y along the ray
    # silhouettes of the moulded bars, projected along the sun onto the glass plane y=GLASS_Y
    y0, y1 = LEAF_Y; g0, g1 = GLASS_Y - .006, GLASS_Y + .006; bx, bo = .010, .009
    def pj(v, y, k): return v + (GLASS_Y - y) * k
    def edge_hi(e, k):    # solid lies BELOW coordinate e (left stile / lower rail): highest shadow coordinate
        return max(pj(e, g0, k), pj(e, g1, k), pj(e - bx, y0, k), pj(e - bo, y1, k))
    def edge_lo(e, k): return min(pj(e, g0, k), pj(e, g1, k), pj(e + bx, y0, k), pj(e + bo, y1, k))
    panes = []; eff = []
    fy0 = FIX_Y[0]
    for c, (a, b) in enumerate(PX):
        for r, (l, h) in enumerate(PZ):
            panes.append(dict(col=c, row=r, x=[round(a, 5), round(b, 5)], z=[round(l, 5), round(h, 5)]))
            xa, xb = edge_hi(a, dx), edge_lo(b, dx); za, zb = edge_hi(l, dz), edge_lo(h, dz)
            if c == 0: xb = min(xb, pj(XC - .013, y0 - .0085, dx))              # cover strip
            if c == 0: xa = max(xa, pj(OPEN_X[0] + FIX_W, FIX_Y[1], dx), pj(OPEN_X[0] + FIX_W, FIX_Y[0], dx))
            if c == 1: xa = max(xa, pj(XC + .013, y0 - .0085, dx)); xb = min(xb, -.305)      # the soft right plaster corner (its silhouette along the sun, +-2 mm over the height), measured on the mesh
            if r == 3: zb = min(zb, pj(OPEN_Z[1] - FIX_W, FIX_Y[1], dz), pj(OPEN_Z[1], WALL_Y + .018, dz))
            if r == 0: za = max(za, pj(OPEN_Z[0] + FIX_W, FIX_Y[0], dz), pj(OPEN_Z[0], SILL_Y[0] + .009, dz))
            eff.append(dict(col=c, row=r, x=[round(float(xa), 5), round(float(xb), 5)], z=[round(float(za), 5), round(float(zb), 5)]))
    J = dict(note='Blender axes, metres. plane_y = glass plane. To test a point p: t=(plane_y-p.y)/d.y (negative), q=p+d*t; lit where q lies in a pane. '
                  'panes = true glass openings between the moulded bars. panes_effective = the same openings narrowed by the depth (4 cm) and moulding of the bars, fixed frame, cover strip and '
                  'reveal for the contract sun direction: use these for the runtime shadow. penumbra: full width of the soft edge in the plane of the window = 2*tan(0.8deg)*distance.',
             plane_y=GLASS_Y, sun_dir=[round(float(v), 6) for v in SUN_D], sun_angular_diameter_deg=1.6, columns=2, rows=4, panes=panes, panes_effective=eff,
             bar_width=BAR_W, bar_depth_y=list(LEAF_Y), meeting_stile_width_total=2 * MEET_W + .002, stile_width=STILE_W, rail_bottom=RAIL_B, rail_top=RAIL_T, fixed_frame_visible=FIX_W, fixed_frame_y=list(FIX_Y),
             opening_x=list(OPEN_X), opening_z=list(OPEN_Z), wall_inner_y=WALL_Y,
             gltf_note='in the Y-up glb: X=x, Y=z, Z=-y')
    json.dump(J, open(BUILD + '/window_gobo.json', 'w'), indent=1); return J


def main():
    gobo()
    bpy, objs = build()
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import shop_light
    shop_light.setup_scene(bpy)
    for o in bpy.data.objects: o.select_set(o.name in [x.name for x in objs])
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=BUILD + '/shop_shell.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_normals=True, export_tangents=True, export_texcoords=True,
                              export_vertex_color='MATERIAL', export_image_format='AUTO', export_materials='EXPORT', export_cameras=False, export_lights=False)
    bpy.ops.file.make_paths_relative() if False else None
    bpy.ops.wm.save_as_mainfile(filepath=BUILD + '/shop_shell.blend')
    print('glb', os.path.getsize(BUILD + '/shop_shell.glb') // 1024, 'KB')


if __name__ == '__main__': main()
