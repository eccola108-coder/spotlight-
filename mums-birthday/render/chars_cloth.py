"""Clothes: thick shells melted from a torso shape and sleeves (distance fields) with folds, ribbed bands, seams;
skirts, aprons and shawls as folded sheets with thickness; shoes."""
import numpy as np
from chars_sdf import *
from chars_body import unit, V3


def grid_quads(n, K, wrap=True):
    i, j = np.meshgrid(np.arange(n - 1), np.arange(K if wrap else K - 1), indexing='ij'); j2 = (j + 1) % K
    return np.stack([i * K + j, i * K + j2, (i + 1) * K + j2, (i + 1) * K + j], -1).reshape(-1, 4)


class Top:
    """jumper, shirt, bodice. g: garment numbers"""
    def __init__(s, body, g):
        s.b, s.g = body, g; t = g['torso']
        s.loft = Loft(t['z'], t['w'], t['f'], t['b'], n=t.get('n', 2.35), round_end=.02)
        j = body.j; A, B, C = j['upperarm.L'], j['forearm.L'], j['hand.L']
        s.A, s.B, s.C = A, B, C; s.a1, s.a2 = unit(B - A).astype(F), unit(C - B).astype(F)
        s.L1, s.L2 = np.linalg.norm(B - A), np.linalg.norm(C - B)
        s.end = g.get('sleeve_end', 1.0)            # 0..1 along upper arm + fore arm (1 = wrist)
        s.rs = spline(np.linspace(0, 1, len(g['sleeve'])), g['sleeve'])
        s.neckc = np.asarray(g['neck_c'], F); s.neckR = rot(rx=g.get('neck_tilt', 20)).astype(F)

    def arm_co(s, Q):
        """along-arm distance, radius and angle for the left side"""
        t1 = np.clip((Q - s.A) @ s.a1, -.2, s.L1); t2 = np.maximum((Q - s.B) @ s.a2, 0)
        on2 = ((Q - s.B) @ unit(s.a1 + s.a2).astype(F)) > 0
        d1 = Q - s.A - t1[:, None] * s.a1; d2 = Q - s.B - t2[:, None] * s.a2
        d = np.where(on2[:, None], d2, d1); l = np.where(on2, s.L1 + t2, t1)
        fr = np.array([0, -1, 0], F); side = np.cross(s.a1, fr)
        return l, np.sqrt((d * d).sum(1) + 1e-12), np.arctan2(d @ side, d @ fr)

    def sleeve(s, Q):
        l, r, ph = s.arm_co(Q); LT = s.L1 + s.L2; q = l / LT; g = s.g
        rad = s.rs(np.clip(q, 0, 1))
        # folds: at the elbow (inside) and where the sleeve bunches above the cuff
        f = g.get('fold', .003)
        inner = .5 + .5 * np.cos(ph - .3)
        w = np.sin(2 * np.pi * (l / .030 + .30 * np.sin(ph * 1 + 1) + .22 * np.sin(l * 90 + ph * 2)))
        rad = rad + f * w * (np.exp(-((l - s.L1) / .040) ** 2) * (.25 + .75 * inner) + .65 * np.exp(-((l - LT * s.end + .050) / .030) ** 2)
                             + .45 * np.exp(-((l - .03) / .045) ** 2) * (1 - inner))
        d = (r - rad) * .9
        cap = np.sqrt(((Q - s.A) ** 2).sum(1)) - s.rs(np.zeros(1))[0]
        d = np.where(l < 0, np.maximum(cap, -9), d)
        return d, l, ph

    def outer(s, P):
        g = s.g; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); z = P[:, 2]
        d = s.loft(P)
        f = g.get('fold', .003)
        ang = np.arctan2(P[:, 1], P[:, 0])
        # soft drape: diagonal pulls from the armpits, bunching above the hem
        hem = g['hem']
        dr = np.sin(2 * np.pi * ((z - hem) / .038 + .5 * np.sin(ang * 2 + .7) + .25 * np.sin(ang * 5 + 2)))
        d = d - f * .9 * dr * np.exp(-((z - hem - .058) / .030) ** 2) * (1 if g.get('blouse', 1) else 0)
        pit = s.A + V3(-.012, 0, -.060)
        v = Q - pit; rr = np.sqrt((v ** 2).sum(1)); th = np.arctan2(v[:, 2], -v[:, 0])
        d = d - f * .8 * np.sin(th * 7 + 1) * sm(.015, .04, rr) * sm(.13, .05, rr)
        ds, l, ph = s.sleeve(Q); s._on = (ds < d) & ((Q - s.A) @ s.a1 > .03)
        d = smin(d, ds, g.get('melt', .045))
        # shoulder slope towards the neck
        sh = capsule(Q, s.b.j['neck'] + V3(.02, .008, -.012), s.A + V3(-.012, .004, .004), g.get('yoke', .034), s.rs(np.zeros(1))[0] * .96)
        d = smin(d, sh, .03)
        # seam round the armhole: a fine groove
        if g.get('seam', 1):
            e = (Q - s.A) @ s.a1 + .004 - .010 * np.cos(ph); d = d + .0016 * np.exp(-((e) / .0035) ** 2) * (Q[:, 0] > s.A[0] - .06) * (np.sqrt(((Q - s.A) ** 2).sum(1)) < .09)
        return d, l, ph

    def sdf(s, P):
        g = s.g; d, l, ph = s.outer(P); Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); z = P[:, 2]; th = g.get('thick', .006)
        LT = s.L1 + s.L2; end = LT * s.end; on = s._on
        # bands: pulled in with a rounded lip
        if g.get('rib', .03):
            rb = g['rib']
            d = d + .0030 * np.exp(-((z - g['hem'] - rb) / .0040) ** 2) * ~on + on * .0026 * np.exp(-((l - end + rb) / .0036) ** 2)
        d0 = d
        # open ends
        d = smax(d, np.where(on, -9, g['hem'] - z), .008)
        d = smax(d, np.where(on, l - end, -9), .007)
        from chars_build import QUALITY
        vx = g.get('vox', .0036) * QUALITY; th = max(th, 2.4 * vx)          # lips stay thicker than the mesh step
        inner = np.where(on, 9, smax(d0 + th, z - g['hem'] - .030, .005))
        d = smax(d, -inner, .004)
        t2 = np.maximum((Q - s.A) @ s.a1, 0); rw = float(s.rs(np.array([s.end]))[0]); ax = np.where(on, l, 0); _, r, _ = s.arm_co(Q)
        rin = max(rw - max(th, 2.4 * vx), float(np.interp(s.end, [0, .5, .8, 1], [s.b.b['arm_r'][0], s.b.b['arm_r'][2], s.b.b['arm_r'][3], s.b.b['arm_r'][4]])) + .0025)
        d = smax(d, -np.where(on, smax(r - rin, end - .020 - l, .006), 9), .004)
        # neck opening
        q = (P - s.neckc) @ s.neckR; rx, ry = g['neck_r']
        rho = np.sqrt((q[:, 0] / rx) ** 2 + (q[:, 1] / ry) ** 2 + 1e-9); e = (rho - 1) * min(rx, ry)
        if g.get('neck_v'):                       # a soft V in front
            pass
        deep = np.minimum(d0 + .0065, -(q[:, 2] - .002))          # never cut through the back of the garment
        d = smax(d, -smax(np.maximum(e, -(q[:, 2] + .03)), deep, .003), .006)
        if g.get('collar_h', 0):
            hh, tt = g['collar_h'], g.get('collar_t', .006)
            a = np.maximum(np.abs(q[:, 2] - g.get('collar_z', .0)) - hh, 0); roll = np.sqrt(np.maximum(e - .001, 0) ** 2 * 1 + np.minimum(e - .001, 0) ** 2 + a * a) - tt
            d = smin(d, roll, .006)
        return d

    def uv(s, P):
        """part (0 torso, 1 left, 2 right sleeve) and metric coordinates"""
        Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
        ds, l, ph = s.sleeve(Q); dt = s.loft(P); e = (Q - s.A) @ s.a1
        part = np.where((e > .0) & (ds < dt + .004), np.where(P[:, 0] > 0, 1, 2), 0)
        ang = np.arctan2(P[:, 0], -P[:, 1])
        u = np.where(part == 0, ang * .105, ph * .032); v = np.where(part == 0, P[:, 2], l)
        per = np.where(part == 0, .105 * 2 * np.pi, .032 * 2 * np.pi)
        return part, u, v, per


def uv_loops(Q, part, u, v, per):
    """per-corner uv with the wrap-around and part changes repaired"""
    pu = part[Q]; f = pu.max(1)
    U, Vv, Pp = u[Q].copy(), v[Q], per[Q]
    ref = U[:, :1]; U -= np.round((U - ref) / Pp) * Pp
    return np.stack([U, Vv], -1)


class Skirt:
    """folded sheet from the waist down; rest pose positions, double sided with a rolled hem"""
    def __init__(s, g): s.g = g

    def surface(s, th, q, seed=3):
        """outside of the cloth on a grid of angles and heights (0 waist .. 1 hem): points, normals"""
        g = s.g; rnd = np.random.RandomState(seed); nz = len(q); wrap = abs(th[-1] - th[0]) > 6
        W, Fd, B = spline(g['q'], g['w']), spline(g['q'], g['f']), spline(g['q'], g['b'])
        m = g.get('pleats', 13); amp = g.get('amp', .016); ph0 = rnd.uniform(0, 6)
        # uneven pleats: warp the angle a little
        w = th + .10 * np.sin(2 * th + 1) + .06 * np.sin(3 * th + ph0)
        fold = np.cos(m * w); fold = np.sign(fold) * np.abs(fold) ** g.get('sharp', .8)
        fold2 = np.cos(m * .5 * w * 2 + np.sin(3 * th)) * .0
        varr = 1 + .35 * np.sin(4 * th + 2) 
        Ro = []
        for k in range(nz):
            a = amp * varr * sm(g.get('a0', .0), 1, q[k]) ** g.get('apow', .9); base = amp * .22 * np.cos(m * 2 * w) * sm(0, .15, q[k]) * sm(.5, .1, q[k])
            wd, fd, bd = W(q[k:k + 1])[0], Fd(q[k:k + 1])[0], B(q[k:k + 1])[0]
            c, sn = np.cos(th), np.sin(th); d = np.where(sn < 0, fd, bd)
            n = 2.25; r = (np.abs(c / wd) ** n + np.abs(sn / d) ** n) ** (-1 / n)
            r = r + fold * a + base
            z = g['top'] + (g['hem'] - g['top']) * q[k] - g.get('wave', .006) * (fold * .5 - .5) * q[k] ** 3 * -1
            Ro.append(np.stack([r * c, r * sn + g.get('y', 0), z], 1))
        O = np.stack(Ro)                     # nz x nang x 3
        du = (np.roll(O, -1, 1) - np.roll(O, 1, 1)) if wrap else np.gradient(O, axis=1); dv = np.gradient(O, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        N *= -np.sign((N[:, :, 0] * np.cos(th) + N[:, :, 1] * np.sin(th)).mean())
        return O, N

    def build(s, nang=220, nz=34, seed=0):
        g = s.g; th = np.linspace(0, 2 * np.pi, nang, endpoint=False); q = np.linspace(0, 1, nz)
        O, N = s.surface(th, q, seed)
        t = g.get('thick', .005)
        # rows: outside top -> hem -> rolled edge -> inside up
        edge = [O[-1] - N[-1] * t * (.5 - .5 * np.cos(a)) + np.array([0, 0, -1]) * t * .55 * np.sin(a) for a in (np.pi * .25, np.pi * .5, np.pi * .75)]
        I = O - N * t
        R = np.concatenate([O, np.stack(edge), I[::-1][:int(nz * .8)]]); n = len(R)
        V = R.reshape(-1, 3); Q = grid_quads(n, nang)
        qq = np.concatenate([q, [1, 1, 1], q[::-1][:int(nz * .8)]])
        uvv = np.stack([np.tile(th * .15, n), np.repeat(qq * (g['top'] - g['hem']), nang)], 1)
        # front half-turn of the faces to look outwards
        v0, v1, v2 = V[Q[0, 0]], V[Q[0, 1]], V[Q[0, 3]]
        if np.cross(v1 - v0, v2 - v0) @ N[0, 0] < 0: Q = Q[:, ::-1]
        return V.astype(F), Q, uvv.astype(F), np.repeat(qq, nang), 2 * np.pi * .15


class Trousers:
    def __init__(s, body, g):
        s.b, s.g = body, g; t = g['torso']; s.loft = Loft(t['z'], t['w'], t['f'], t['b'], n=2.3, round_end=.03)
        j = body.j; s.A, s.B, s.C = j['thigh.L'], j['shin.L'], j['foot.L']; s.zt = s.A[2]
        s.rl = spline(np.array(g['leg_z']), g['leg_r'])
        s.cx = spline([s.C[2] - .03, s.C[2], s.B[2], s.A[2], s.A[2] + .05], [s.C[0], s.C[0], s.B[0], s.A[0], s.A[0]])
        s.cy = spline([s.C[2] - .03, s.C[2], s.B[2], s.A[2], s.A[2] + .05], [s.C[1], s.C[1] - .002, s.B[1], s.A[1], s.A[1]])

    def outer(s, P):
        g = s.g; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); z = P[:, 2]
        x, y = Q[:, 0] - s.cx(z), Q[:, 1] - s.cy(z); ph = np.arctan2(y, x); r = np.sqrt(x * x + y * y + 1e-12)
        R = s.rl(z); f = g.get('fold', .003); kz = s.B[2]; hem = g['hem']
        w = np.sin(2 * np.pi * (z / .034 + .35 * np.sin(ph + .5) + .2 * np.sin(ph * 2 + z * 60)))
        R = R + f * w * (.8 * np.exp(-((z - kz + .01) / .045) ** 2) * (.5 + .5 * np.sin(ph)) + np.exp(-((z - hem - .030) / .030) ** 2)) 
        R = R + f * .5 * np.sin(2 * np.pi * (z / .05 - ph * .4)) * np.exp(-((z - s.zt + .02) / .05) ** 2)
        d = (r - R) * .93
        d = np.where(z > s.zt + .01, np.maximum(d, np.sqrt(r * r + (z - s.zt - .01) ** 2) - R), d)
        d = smin(d, s.loft(P), .035)
        return d, ph

    def sdf(s, P):
        g = s.g; d, ph = s.outer(P); z = P[:, 2]; hem = g['hem']
        d = d + .0022 * np.exp(-((z - hem - .020) / .003) ** 2) * (1 if g.get('cuffline', 1) else 0)
        # side seams and the middle seam
        d = d + .0013 * np.exp(-(ph / .07) ** 2) + .0015 * np.exp(-(P[:, 0] / .0035) ** 2) * (z > s.zt - .05)
        d0 = d; d = smax(d, hem - z, .007); d = smax(d, z - g['top'], .007)
        inner = smax(d0 + .0055, z - hem - .030, .005)
        return smax(d, -inner, .003)

    def uv(s, P):
        d, ph = s.outer(P); u = ph * .05
        return np.where(P[:, 0] > 0, 1, 2), u, P[:, 2], np.full(len(P), .05 * 2 * np.pi)


class Shoe:
    """left shoe in its own frame: heel at y=+, toe -y, ground z=0. size = foot length"""
    def __init__(s, kind, L, w=1.0): s.k, s.L, s.w = kind, L, w

    def plan(s, x, y):
        """distance to the sole outline (feet are not straight: the inside is hollow)"""
        L, w = s.L, s.w
        # y from heel +.30L to toe -.70L
        q = np.stack([x, y, 0 * x], 1).astype(F)
        pts = [(0.006 * 0, .20 * L, 0), (.012 * L, -.05 * L, 0), (.030 * L, -.38 * L, 0), (.000 * L, -.53 * L, 0)]
        return chain(q, [np.array(p) for p in pts], [.158 * L * w, .140 * L * w, .200 * L * w, .165 * L * w], .05 * L)

    def sdf(s, P):
        L, w, k = s.L, s.w, s.k; x, y, z = P[:, 0], P[:, 1], P[:, 2]; e = s.plan(x, y); heel = 0.0
        yy = y / L
        if k == 'pump':
            lift = .24 * L * sm(-.34, .16, yy) * .55; z = z - lift
        solet = dict(maryjane=.085, sneaker=.125, pump=.045, slipper=.07, boot=.10)[k] * L
        sole = smax(e - .012 * L, np.abs(z - solet / 2) - solet / 2, .02 * L)
        # upper: height over the foot, from toe cap to the ankle
        H = spline([-.72, -.60, -.45, -.28, -.10, .08, .22, .36], dict(
            maryjane=[.10, .245, .285, .30, .33, .36, .38, .36], sneaker=[.14, .29, .335, .40, .52, .60, .62, .58],
            pump=[.07, .185, .215, .235, .27, .31, .34, .33], slipper=[.14, .29, .34, .37, .40, .42, .42, .38], boot=[.14, .29, .35, .45, .6, .7, .72, .7])[k])(yy) * L
        v = np.clip(z / np.maximum(H, 1e-4), 0, 1.3)
        shrink = .040 * L * v + .115 * L * np.maximum(v - .25, 0) ** 2
        up = smax(e + shrink, z - H, .05 * L); up = smax(up, -z, .01)
        d = smin(up, sole, .006 * L)
        d = d + .010 * L * np.exp(-((z - solet * 1.04) / (.012 * L)) ** 2)          # welt line
        # opening
        if k in ('maryjane', 'pump', 'slipper'):
            oy, ry = dict(maryjane=(.02, .30), pump=(-.02, .345), slipper=(.10, .235))[k]
            c = np.sqrt((x / (.118 * L * w)) ** 2 + ((y / L - oy) / ry) ** 2 + 1e-9) - 1
            hole = smax(c * .11 * L, .13 * L - z + 0.0, .02 * L); d = smax(d, -hole, .016 * L)
            if k == 'maryjane':
                yc = -.055 * L; zc = .30 * L
                # strap over the instep, following an arch
                th = np.sqrt((x / (.150 * L * w)) ** 2 + ((z - .13 * L) / (.265 * L)) ** 2 + 1e-9)
                st = np.sqrt((np.maximum(np.abs((th - 1) * .16 * L) - .008 * L, 0)) ** 2 + np.maximum(np.abs(y - yc) - .040 * L, 0) ** 2) - .010 * L
                st = np.maximum(st, .10 * L - z); d = smin(d, st, .012 * L)
                d = smin(d, ellipsoid(np.stack([x, y, z], 1), (.148 * L * w, yc, .24 * L), (.022 * L, .036 * L, .036 * L)), .004 * L)
        else:
            c = np.sqrt((x / (.120 * L * w)) ** 2 + ((y / L - .15) / .17) ** 2 + 1e-9) - 1
            d = smax(d, -smax(c * .11 * L, .30 * L - z, .02 * L), .018 * L)
            # tongue, toe cap line and laces
            tl = ellipsoid(np.stack([x, y, z], 1), (0, -.045 * L, .50 * L), (.085 * L, .045 * L, .16 * L), rot(rx=38)); d = smin(d, tl, .02 * L)
            cap = np.sqrt((x / .2 / L) ** 2 + ((yy + .70) / .22) ** 2) - 1; d = d + .007 * L * np.exp(-(cap / .05) ** 2) * (z > solet)
            for i in range(4):
                y0 = (-.36 + .085 * i) * L; z0 = H_at(s, k, y0 / L) + .012 * L
                lc = capsule(np.stack([x, y, z], 1), (-.085 * L, y0, z0 - .035 * L), (0, y0 - .012 * L, z0), .016 * L); lc = np.minimum(lc, capsule(np.stack([x, y, z], 1), (.085 * L, y0, z0 - .035 * L), (0, y0 - .012 * L, z0), .016 * L))
                d = smin(d, lc, .005 * L)
        if k == 'pump':
            zz = P[:, 2]; hl = capsule(P, (0, .225 * L, 0), (0, .20 * L, .14 * L), .060 * L, .115 * L); hl = smax(hl, -zz, .004); d = smin(d, hl, .03 * L)
        return d


def H_at(s, k, yy):
    return float(spline([-.72, -.60, -.45, -.28, -.10, .08, .22, .36], [.14, .29, .335, .40, .52, .60, .62, .58])(np.array([yy]))[0] * s.L)


def ring(c, R, rx, ry, rt, n=72, K=10, flat=1.0, fn=None):
    """closed band (elliptic torus) for sashes, waistbands, necklaces"""
    th = np.linspace(0, 2 * np.pi, n, endpoint=False); ph = np.linspace(0, 2 * np.pi, K, endpoint=False)
    C = np.stack([rx * np.cos(th), ry * np.sin(th), 0 * th], 1); N = np.stack([np.cos(th) / rx, np.sin(th) / ry, 0 * th], 1); N /= np.linalg.norm(N, axis=1, keepdims=True)
    V = C[:, None] + N[:, None] * (np.cos(ph) * rt)[None, :, None] + np.array([0, 0, 1.0]) * (np.sign(np.sin(ph)) * np.abs(np.sin(ph)) ** .6 * rt * flat)[None, :, None]
    if fn is not None: V = fn(V, th, ph, N)
    V = V.reshape(-1, 3) @ np.asarray(R).T + np.asarray(c)
    i, j = np.meshgrid(np.arange(n), np.arange(K), indexing='ij'); i2, j2 = (i + 1) % n, (j + 1) % K
    Q = np.stack([i * K + j, i2 * K + j, i2 * K + j2, i * K + j2], -1).reshape(-1, 4)
    return V.astype(F), Q
