"""People of the parade: sculpted from distance fields, posed by joints. Own space: facing -y, x to the right of the picture, z up, metres."""
from cn import *

INK = '#1b1212'


def unit(v):
    v = np.array(v, float)
    return v / max(np.linalg.norm(v), 1e-9)


def ik(a, b, l1, l2, pole):
    """Middle joint of an arm or a leg; pole = where the elbow or knee points."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    L = max(np.linalg.norm(d), 1e-6)
    d = d / L
    L = min(L, (l1 + l2) * .995)
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    h = math.sqrt(max(l1 * l1 - x * x, 0))
    p = unit(np.array(pole, float) - d * (np.array(pole, float) @ d))
    return a + d * x + p * h, a + d * L


def rgb(h):
    return np.array(srgb(h)[:3])


def skinmat():
    m = paint('skin', .46, .06, .0)
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Subsurface Weight'].default_value = .22
    b.inputs['Subsurface Radius'].default_value = (.6, .25, .15)
    b.inputs['Subsurface Scale'].default_value = .03
    return m


# ---------- the head: about one unit high ----------
def f_face(smile=1.0, slim=0.0, calm=False, old=0.0):
    w = 1 - .07 * slim
    sm_ = curve([(.045, -.5, -.115), (.15, -.47, -.17), (.215, -.42, -.27)], 7)           # from the nose round the mouth
    bg_ = curve([(.09, -.47, -.045), (.18, -.455, -.075), (.27, -.4, -.035)], 6)           # under the eye
    fh_ = [curve([(0, -.47, z), (.12, -.455, z + .012), (.24, -.39, z - .01)], 5) for z in (.285, .335)]

    def mouth(P):
        q = P.copy()
        if calm:                                                   # a closed smile
            q[..., 2] = q[..., 2] - 2.6 * smile * np.minimum(q[..., 0], .2) ** 2
            return ell(q, (0, -.42, -.262), (.125, .16, .0055))
        q[..., 2] = q[..., 2] - 1.5 * np.minimum(q[..., 0], .2) ** 2 * (.6 + .4 * smile)
        up = ell(q, (0, -.42, -.262), (.15, .16, .02 + .062 * smile))
        return np.maximum(up, (q[..., 2] + .243) * .9)             # flat above, round below: a laughing mouth

    def f(P):
        P = mir(P)
        d = ell(P, (0, .07, .13), (.455, .49, .45))
        d = smin(d, ell(P, (0, -.09, -.16), (.355 * w, .355, .345)), .16)
        d = smin(d, ell(P, (.2 * w, -.285, -.17), (.155, .135, .125)), .09)       # cheeks
        d = smin(d, ell(P, (0, -.335, -.425), (.105, .085, .07)), .1)              # chin
        d = smin(d, ell(P, (0, -.36, .2), (.25, .09, .12)), .12)                   # forehead
        d = smin(d, ell(P, (.18, -.33, -.085), (.115, .085, .06)), .06)             # under the eye
        d = smax(d, -ell(P, (.168, -.475, .05), (.112, .085, .078)), .05)           # sockets
        d = smin(d, cap(P, (0, -.405, .07), (0, -.455, -.07), .024, .036), .06)
        d = smin(d, ell(P, (0, -.475, -.092), (.052, .05, .044)), .035)             # tip of the nose
        d = smin(d, ell(P, (.043, -.445, -.105), (.03, .034, .027)), .025)
        d = smin(d, ell(P, (.445, .03, -.03), (.045, .085, .115)), .03)             # ears
        d = smax(d, -ell(P, (.49, .0, -.02), (.035, .045, .07)), .03)
        if smile > 0:
            m = mouth(P)
            if calm:
                d = d - .017 * np.exp(-((m - .012) / .02) ** 2) * (P[..., 1] < -.2) * np.clip((.15 - P[..., 0]) / .06, 0, 1)
                d = smax(d, -m, .007)
            else:
                d = d - .013 * np.exp(-(m / .022) ** 2) * (P[..., 1] < -.2)            # lips
                d = smax(d, -m, .012)
        if old:
            for pts, dp in [(sm_, .016), (bg_, .008)] + [(q_, .007) for q_ in fh_]:
                d = d + dp * old * np.exp(-(chain(P, pts, [.001] * len(pts), .001) / .016) ** 2)
        d = smin(d, cap(P, (0, .06, -.4), (0, .1, -.75), .15, .15), .07)           # neck
        return d
    return f, mouth


def c_face(mouth, skin, lip='#c0564e', blush='#e0705a', calm=False):
    sk, lp, bl, inn = rgb(skin), rgb(lip), rgb(blush), rgb('#5b1118')

    def f(P):
        M = mir(P)
        col = np.repeat(sk[None], len(P), 0)
        g = lambda c, r: np.exp(-(((M - np.array(c)) / np.array(r)) ** 2).sum(1))
        col = blend(col, bl, .5 * g((.24, -.36, -.14), (.12, .2, .09)))
        col = blend(col, bl, .28 * g((0, -.5, -.1), (.07, .1, .05)))
        col = blend(col, bl, .3 * g((.47, .0, -.03), (.08, .1, .12)))
        m = mouth(M.copy())
        fr = (M[:, 1] < -.2).astype(float)
        col = blend(col, lp, ((1 - step(m, .03, .045)) * np.clip((.145 - M[:, 0]) / .03, 0, 1) if calm else 1 - step(m, .016, .03)) * fr * .85)
        col = blend(col, inn, (m < .004) * fr)
        return col
    return f


def oncap(az, el, k=1.0):
    """A point over the hair: az 0 = front, el 0 = level of the brows."""
    return np.array([.5 * k * math.cos(el) * math.sin(az), .1 - .52 * k * math.cos(el) * math.cos(az), .165 + .48 * k * math.sin(el)])


def locks(kind):
    """Thick locks: (points, radii)."""
    out = []

    def lock(a0, e0, a1, e1, r=.06, k0=.97, k1=1.02, lift=.03):
        t = np.linspace(0, 1, 6)
        out.append((np.array([oncap(a0 + (a1 - a0) * x ** .8, e0 + (e1 - e0) * x, k0 + (k1 - k0) * x + lift * math.sin(pi * x)) for x in t]), r * np.array([.75, 1, 1, .85, .55, .12])))
    if kind == 'short':
        for k in range(9):
            a1 = -1.15 + 2.3 * k / 8
            lock(-.55 + .12 * k, 1.05, a1, .3 + .1 * math.cos(k * 2.3), .068)
    if kind == 'up':
        for k in range(11):
            a1 = -1.25 + 2.5 * k / 10
            lock(a1 * 1.0, .5, a1 * .8 + .25, .98 + .06 * math.cos(k * 1.9), .07, .97, 1.13, .03)
    if kind == 'buns':
        for k in range(9):
            a1 = -.92 + 1.84 * k / 8
            lock(a1 * .85, 1.05, a1, .27 + .05 * math.cos(k * 2.1), .062)
    if kind == 'bob':                                                           # a fresh haircut: an even fringe
        for k in range(11):
            a1 = -.98 + 1.96 * k / 10
            lock(a1 * .85, 1.05, a1, .31, .058)
    if kind == 'shaggy':                                                        # long ago it was cut: hair into the eyes
        for k in range(10):
            a1 = -1.15 + 2.3 * k / 9
            lock(a1 * .7, 1.1, a1 + .1 * math.sin(k * 2.7), .06 + .12 * math.cos(k * 2.3), .075, .97, 1.08, .05)
        for k in range(7):
            a1 = -2.4 + 4.8 * k / 6
            lock(a1, .75, a1 + .25 * math.cos(k * 3.1), .35 + .2 * math.sin(k * 1.7), .07, 1.0, 1.16, .05)
    if kind in ('bun', 'long'):
        for sd in (-1, 1):
            for k in range(5):
                lock(.05 * sd, 1.18 - .1 * k, sd * (1.02 + .15 * k), .5 - .17 * k, .07, .98, 1.0, .02)
    return out


def f_hair(kind):
    L_ = locks(kind)

    def f(P0):
        P = mir(P0)
        x0, x, y, z = P0[..., 0], P[..., 0], P[..., 1], P[..., 2]
        d = ell(P, (0, .1, .165), (.5, .52, .48))
        d = smax(d, -ell(P, (0, -.62, -.1), (.425, .5, .5)), .05)                 # the face stays free
        d = smax(d, -(z + (.2 if kind not in ('short', 'up') else .12) + .5 * np.clip(-y, 0, 1)), .05)
        a = np.arctan2(x0 + .12, -(y - .15))
        r = np.sqrt((x0 + .12) ** 2 + (y - .15) ** 2)
        d = d + .008 * np.cos(a * 26 + r * 5) * np.clip(r * 3, 0, 1)
        for pts, rad in L_:
            d = smin(d, chain(P0, pts, rad, .03), .022)
        if kind == 'buns':
            d = smin(d, ell(P, (.36, .1, .52), (.17, .17, .17)) + .008 * np.cos(np.arctan2(z - .52, y - .1) * 12), .02)
        if kind == 'bob':                                                          # straight to the chin
            q = ell(P, (0, .16, -.06), (.49, .42, .4))
            q = smin(q, chain(P, curve([(.43, -.04, .12), (.49, -.1, -.1), (.47, -.12, -.3)], 6), [.09, .105, .11, .11, .11, .1], .03), .06)
            q = smax(q, -ell(P, (0, -.62, -.1), (.405, .5, .6)), .04)
            q = smax(q, -(z + .36), .02)
            d = smin(d, q + .006 * np.cos(np.arctan2(x0, y - .1) * 30), .05)
        if kind in ('long', 'shaggy'):                                             # down over the shoulders
            q = ell(P, (0, .3, -.22), (.4, .2, .62))
            q = smin(q, chain(P, curve([(.42, .0, .1), (.47, -.02, -.2), (.45, -.06, -.5), (.4, -.08, -.8)], 6), [.09, .1, .1, .09, .07, .02], .03), .06)
            d = smin(d, q + .009 * np.cos(np.arctan2(x0, y - .1) * 24 + z * 4), .05)
        if kind == 'bun':
            d = smin(d, ell(P, (0, .58, .3), (.2, .17, .2)) + .008 * np.cos(np.arctan2(z - .3, x0) * 14), .02)
        return d
    return f


def face(parent, loc=(0, 0, 0), rot=(0, 0, 0), scale=.33, skin='#eab491', hair='short', haircol=INK, smile=1.0, look=(0, 0), slim=0.0, st=.011,
         band=None, hat=None, lids=.26, brow=0.0, lip='#c0564e', lady=False, calm=False, old=0.0, eye='#4a2413', flowers=True):
    if lady:
        lip = '#b8303a'
    H = empty('face', loc, rot, scale, parent)
    f, mo = f_face(smile, slim, calm, old)
    mesh_from(f, c_face(mo, skin, lip, calm=calm), (-.56, -.6, -.72), (.56, .62, .66), st, 'facem', skinmat(), H)
    if smile > 0 and not calm:                                                  # teeth and tongue
        def teeth(P):
            q = P.copy()
            q[..., 2] = q[..., 2] - 1.5 * np.minimum(np.abs(q[..., 0]), .2) ** 2 * (.6 + .4 * smile)
            d = np.maximum(ell(q, (0, -.2, -.24), (.17, .228, .5)), -ell(q, (0, -.17, -.24), (.16, .2, .5)))
            return np.maximum(d, np.abs(q[..., 2] + .25) - .026)
        mesh_from(teeth, lambda P: np.repeat(rgb('#fffaf0')[None], len(P), 0), (-.2, -.45, -.33), (.2, 0, -.12), st * .8, 'teeth', mat('toothm', '#fffaf0', .25, coat=.5, emit='#fff4e4', estr=.12), H)
        sphere('tongue', .1, (0, -.27, -.33), mat('ton', '#d4626a', .35, coat=.4), (.95, 1, .42), parent=H, seg=24)
    white, dark, black = mat('ew', '#fffaf2', .12, coat=1), mat('eb' + eye, eye, .12, coat=1), mat('ep', '#0c0607', .05, coat=1)
    lidm = mat('lid' + skin, skin, .5, sss=.1)
    lash = mat('lash', '#140c0c', .5)
    for s in (-1, 1):
        e = empty('eye', (.165 * s, -.322, .03), (0, 0, s * .1), 1, H)
        sphere('ball', .108, (0, 0, 0), white, parent=e, seg=32)
        G = empty('gaze', (0, 0, 0), (-look[1], 0, look[0] - s * .1), 1, e)
        sphere('iris', .066, (0, -.0665, 0), dark, (1, .72, 1.05), parent=G, seg=32)
        sphere('pup', .04, (0, -.0855, 0), black, (1, .72, 1.05), parent=G, seg=24)
        sphere('hl', .0135, (-.024, -.121, .027), mat('hl', '#ffffff', .2, emit='#ffffff', estr=2.2), parent=G, seg=12)

        def lid(f0, f1, r=.1155, curveup=0.0):
            def fn(u, v):
                al = (u - .5) * 2 * 1.36
                f = f0 - curveup * (1 - math.cos(al)) + (f1 - f0) * v
                return (r * math.sin(al), -r * math.cos(al) * math.cos(f), r * math.cos(al) * math.sin(f))
            return fn
        up, lo = .92 - lids * 1.1, -.66 + .2 * max(smile, .3) + .1 * old
        for k, (f0, f1, c) in enumerate(((up, 2.5, -.12), (lo, -2.3, -.3))):
            fn = lid(f0, f1, curveup=c)
            grid('lid', 22, 10, fn, lidm, parent=e, solid=.014 if k == 0 else .006, sub=1)
            if k == 0:
                tube('lash', [tuple(np.array(fn(u, -.01)) * 1.06) for u in np.linspace(.04, .96, 11)], .0105, lash, e, radii=[.3, .7, 1, 1.1, 1.1, 1.1, 1.1, 1.1, 1, .7, .3])
        if lady:
            for k, u in enumerate((.1, .2)) if s < 0 else enumerate((.9, .8)):
                q = np.array(lid(up, 2.5, curveup=-.12)(u, -.01)) * 1.06
                tube('lash', [tuple(q), tuple(q + [.02 * s, -.012, .008]), tuple(q + [.045 * s, -.016, .03 - .006 * k])], .009, lash, e, radii=[1, .8, .1], res=3)
            sphere('ring', .034, (.475 * s, -.02, -.2), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), (.7, .7, 1.5), parent=H, seg=14)
        b = curve([(.06, -.452, .19 + brow * .0), (.165, -.468, .222 + brow * .03), (.29, -.395, .17 + .02 * lady)], 7)
        tube('brow', [(p[0] * s, p[1], p[2]) for p in b], .022, mat('hairb' + haircol, haircol, .6), H, radii=list(np.array([.7, 1, 1.1, 1.05, .85, .55, .15]) * (.62 if lady else 1)))
    if hair and hat is None:
        m = paint('hairp', .34, .35, .0)
        hc = rgb(haircol)
        mesh_from(f_hair(hair), lambda P: np.repeat(hc[None], len(P), 0), (-.66, -.62, -.95 if hair == 'long' else -.4), (.66, .82, .76), st * 1.15, 'hair', m, H)
        if hair == 'buns':
            for s in (-1, 1):
                tube('rib', [(s * .36 + .15 * math.cos(a), .1 + .15 * math.sin(a), .4) for a in np.linspace(0, 2 * pi, 13)[:-1]], .032, mat('ribbon', '#c3271f', .5, sheen=.4), H, cyclic=True)
        if lady and flowers:                                                    # flowers in the hair
            for x, z, q in ((.4, .42, 1.0), (.47, .3, .75), (.3, .52, .7)):
                c0 = np.array([x, -.1, z])
                for k in range(5):
                    a = 2 * pi * k / 5
                    sphere('fl', .045 * q, tuple(c0 + np.array([.045 * math.cos(a) * .8, -.02, .045 * math.sin(a)]) * q), mat('flw', '#f2a7b4', .5, sss=.1), (1, .5, 1), parent=H, seg=12)
                sphere('fc', .026 * q, tuple(c0 + [0, -.035 * q, 0]), mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), parent=H, seg=10)
        if hair == 'bun' and flowers:
            tube('pin', [(-.3, .56, .42), (.3, .6, .32)], .018, mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), H)
            sphere('flower', .06, (.3, .58, .32), mat('ribbon', '#c3271f', .5, sheen=.4), parent=H, seg=16)
    if band:                                                                    # a headband tied at the back
        bm_ = mat('band' + band, band, .6, sheen=.4, bump=.1, bscale=30)
        n = 40

        def bd(u, v):
            a = u * 2 * pi
            z = .315 - .05 * math.cos(a - pi) * -1 + (v - .5) * .1
            k = math.sqrt(max(0, 1 - ((z - .14) / .5) ** 2))
            return (.525 * k * math.sin(a), .09 - .555 * k * math.cos(a), z)
        grid('band', n, 5, bd, bm_, parent=H, solid=.03, sub=1)
        for s in (-1, 1):
            grid('tie', 4, 9, lambda u, v, s=s: ((u - .5) * .09 + s * (.05 + .2 * v), .64 + .1 * math.sin(v * 3), .24 - .42 * v), bm_, parent=H, solid=.015, sub=1)
        sphere('knot', .055, (0, .64, .25), bm_, (1.2, .8, 1), parent=H, seg=16)
    if hat:                                                                     # a winter hat with a fur edge
        main, tip = hat
        hm = mat('hat' + main, main, .65, sheen=.5, bump=.12, bscale=26)
        lathe('hat', [(.53, .2), (.55, .3), (.52, .48), (.4, .64), (.2, .73), (.001, .75)], (0, .08, 0), hm, 48, (-.1, 0, 0), (1, 1.05, 1), parent=H, cap=False)
        rg = np.random.default_rng(5)
        N = 5200
        a = rg.uniform(0, 2 * pi, N)
        P = np.stack([.53 * np.cos(a), .08 + .56 * np.sin(a), .23 - .07 * np.sin(a) + rg.normal(0, .035, N)], 1)
        D = np.stack([np.cos(a), np.sin(a), rg.normal(.0, .5, N)], 1)
        fur('hatfur', P, D, .13, furmat('furw', '#e6cfa0', '#fffaf0'), H, .0065, 6, (0, 0, -.2), .1, .4, 10, 6)
        dv = rg.normal(size=(1500, 3))
        dv /= np.linalg.norm(dv, axis=1, keepdims=True)
        fur('hatpom', dv * .03 + [0, .1, .82], dv, .15, furmat('furw', '#e6cfa0', '#fffaf0') if tip == 'w' else furmat('fury', '#d98a12', '#ffd866'), H, .008, 5, (0, 0, -.1), .05, .3, 8, 4)
        if hair in ('bun', 'buns'):                                             # plaits under the hat
            for s in (-1, 1):
                pts = curve([(.42 * s, .0, .1), (.5 * s, -.08, -.2), (.47 * s, -.18, -.5), (.44 * s, -.22, -.78)], 12)
                hm2 = mat('hairb' + haircol, haircol, .4, coat=.3)
                for i, p in enumerate(pts):
                    sphere('pl', .085 - .003 * i, (p[0] + .02 * (-1) ** i, p[1], p[2]), hm2, (1.05, 1, .75), (0, .5 * (-1) ** i, 0), parent=H, seg=16)
                sphere('plr', .06, tuple(pts[-1] - [0, 0, .06]), mat('ribbon', '#c3271f', .5, sheen=.4), (1.3, 1, .6), parent=H, seg=14)
        else:
            hc = rgb(haircol)

            def side(P):
                q = mir(P)
                d = ell(P, (0, .1, .165), (.485, .505, .46))
                d = smax(d, -ell(q, (0, -.62, -.12), (.425, .5, .5)), .04)
                return smax(smax(d, -(P[..., 2] + .12), .04), P[..., 2] - .28, .03)
            mesh_from(side, lambda P: np.repeat(hc[None], len(P), 0), (-.6, -.6, -.3), (.6, .7, .4), st * 1.3, 'hairs', paint('hairp', .34, .35, .0), H)
    return H


# ---------- a fist round a stick; the stick is the z axis, the wrist lies at +y ----------
def f_fist(P):
    d = ell(P, (0, .036, .0), (.034, .026, .047))
    for i in range(4):
        z = -.034 + .0225 * i
        r = .0125 - .001 * abs(i - 1.5)
        pts = [(math.sin(a) * .029 * 1.0, math.cos(a) * .031, z) for a in np.linspace(-.7, -4.4, 7)]
        d = smin(d, chain(P, pts, [r] * 7, .004), .005)
    d = smin(d, chain(P, [(.02, .045, .03), (.036, .012, .04), (.026, -.018, .034), (.0, -.034, .026)], [.015, .0145, .013, .011], .008), .007)
    d = smin(d, cap(P, (0, .045, 0), (0, .13, 0), .025, .027), .02)
    return d


def fist(parent, grip, axis, wrist, skin, mirror=1, s=1.12):
    """grip = middle of the fist, axis = the stick, wrist = the point where the arm comes from."""
    z = unit(axis)
    y = np.array(wrist, float) - np.array(grip, float)
    y = unit(y - z * (y @ z))
    x = np.cross(y, z) * mirror
    key = 'fist' + skin
    sk = rgb(skin)
    bl = rgb('#e0705a')
    src = FISTS.get(key)
    if src is None or src.name not in bpy.data.objects:
        src = mesh_from(f_fist, lambda P: blend(np.repeat(sk[None], len(P), 0), bl, .16 * np.exp(-((P[:, 1] + .03) / .02) ** 2)), (-.07, -.07, -.075), (.07, .15, .075), .0038, 'fist', skinmat(), None)
        src.location = (0, 0, -90)
        FISTS[key] = src
    o = src.copy()
    bpy.context.collection.objects.link(o)
    o.parent = parent
    o.matrix_basis = Matrix(((x[0], y[0], z[0], grip[0]), (x[1], y[1], z[1], grip[1]), (x[2], y[2], z[2], grip[2]), (0, 0, 0, 1))) @ Matrix.Scale(s, 4)
    return o


FISTS, INFO = {}, {}


# ---------- the body ----------
TORSO = np.array([[-.2, .205, .165], [-.12, .195, .158], [.0, .172, .14], [.08, .165, .135], [.2, .186, .142], [.32, .2, .142], [.4, .185, .125], [.46, .12, .09], [.52, .07, .066], [.56, .06, .06]])


def person(loc=(0, 0, 0), rot=0.0, scale=1.0, pelvis=(0, 0, .82), lean=(0, 0, 1), turn=0.0, hands=((-.3, -.1, .8), (.3, -.1, .8)), elbows=((-1, .4, -.6), (1, .4, -.6)),
           feet=((-.11, 0, 0), (.11, 0, 0)), knees=((0, -1, 0), (0, -1, 0)), grips=((0, 0, 1), (0, 0, 1)), head_=dict(), headrot=(0, 0, 0), top='#c3271f', trim='#e2a93a', sash='#e2a93a',
           legs='#2d2a33', shoe='#241d22', skirt=None, fur_=False, st=.0095, buttons=True, pattern=None, hs=.36, skin='#eab491', parent=None, puff=1.0, vest=None, legs_on=True, wrap=None, hem=None, skirtz=.12):
    E = empty('person', loc, (0, 0, rot), scale, parent)
    P0 = np.array(pelvis, float)
    U = unit(lean)
    X = np.array([math.cos(turn), math.sin(turn), 0])
    X = unit(X - U * (X @ U))
    Y = np.cross(U, X)
    fr = np.stack([X, Y, U])
    Ls = .5
    N_ = P0 + U * Ls
    sh = [N_ - U * .085 - X * .165, N_ - U * .085 + X * .165]
    hip = [P0 - X * .085, P0 + X * .085]
    arms, wr = [], []
    for i in (0, 1):
        g = np.array(hands[i], float)
        m0, w0 = ik(sh[i], g, .27, .3, elbows[i])
        d = unit(m0 - g)
        z = unit(grips[i])
        yv = unit(d - z * (d @ z) * .85)
        w = g + yv * .075
        m, w = ik(sh[i], w, .265, .25, elbows[i])
        arms.append((sh[i], m, w))
        wr.append(w)
    leg = []
    for i in (0, 1):
        a = np.array(feet[i], float) + [0, .02, .085]
        k, a = ik(hip[i], a, .385, .385, knees[i])
        leg.append((hip[i], k, a))
    A, B, tr, sa, ve = rgb(top), rgb(top) * .55, rgb(trim), rgb(sash) if sash else None, rgb(vest) if vest else None
    tz, tx, ty = TORSO.T
    pf = puff

    def wrinkles(P, a, m, b, r):
        """Folds that gather at the elbow and the cuff."""
        t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        k = np.linalg.norm(P - m, axis=-1)
        s = np.linalg.norm(P - b, axis=-1)
        return r * (np.sin(k * 95 + P[..., 2] * 40) * np.exp(-(k / .11) ** 2) + .8 * np.sin(s * 120 + P[..., 0] * 30) * np.exp(-(s / .1) ** 2) + .3 * np.sin(t * 40 + P[..., 1] * 50))

    def tor(P):
        q = (P - P0) @ fr.T
        rx, ry = np.interp(q[..., 2], tz, tx) * pf, np.interp(q[..., 2], tz, ty) * pf
        r = np.sqrt((q[..., 0] / rx) ** 2 + (q[..., 1] / ry) ** 2)
        d = (r - 1) * np.minimum(rx, ry) * .92
        a = np.arctan2(q[..., 0], -q[..., 1])
        d = d + .004 * np.sin(a * 9 + q[..., 2] * 18) * np.exp(-((q[..., 2] + .1) / .12) ** 2)
        if hem:                                                                  # a straight hem that stands off a little
            d = d - (.024 if hem > .08 else 0) * np.clip((.03 - q[..., 2]) / .1, 0, 1)
            d = np.maximum(d, np.maximum(-(q[..., 2] + hem), q[..., 2] - .5))
        else:
            d = np.maximum(d, np.maximum(-(q[..., 2] + .2 - .02 * np.sin(a * 5)), q[..., 2] - .5))
        if sash:
            d = np.minimum(d, np.maximum(d - .013 - .004 * np.sin(q[..., 2] * 160 + a * 2), np.abs(q[..., 2] - .055) - .042))
        return d

    def jacket(P):
        d = tor(P)
        for i in (0, 1):
            a, m, w = arms[i]
            e = smin(cap(P, a, m, .078 * pf, .067 * pf), cap(P, m, w, .066 * pf, .056 * pf), .03)
            e = np.maximum(e, (P - w) @ unit(w - m) - .0)
            c = np.maximum(cap(P, m, w, .07 * pf, .062 * pf), -((P - w) @ unit(w - m)) - .05)           # the cuff
            e = np.minimum(e + wrinkles(P, a, m, w, .0042), np.maximum(c, (P - w) @ unit(w - m) - .004))
            d = smin(d, e, .03)
        return d

    def cjac(P):
        q = (P - P0) @ fr.T
        rx = np.interp(q[:, 2], tz, tx) * pf
        col = np.repeat(A[None], len(P), 0)
        dt = tor(P)
        on = (1 - step(dt, .01, .02))
        if pattern:
            g = np.floor(np.stack([q[:, 0] / .13 + .5, q[:, 2] / .13 + (np.floor(q[:, 0] / .13 + .5) % 2) * .5], 1))
            c0 = np.stack([(g[:, 0]) * .13, (g[:, 1] + .5 - (g[:, 0] % 2) * .5) * .13], 1)
            r = np.hypot(q[:, 0] - c0[:, 0], q[:, 2] - c0[:, 1])
            col = blend(col, rgb(pattern), (1 - step(np.abs(r - .034), .005, .011)) * on)
            col = blend(col, rgb(pattern), (1 - step(r, .012, .018)) * on)
        if vest:
            col = blend(col, ve, on)
        front = (q[:, 1] < 0)
        col = blend(col, tr, (1 - step(np.abs(q[:, 0]), .013, .02)) * front * on * (q[:, 2] < .47))
        hz = (hem or .2) - .032
        col = blend(col, tr, (1 - step(q[:, 2], -hz, .01 - hz)) * on)
        col = blend(col, tr, step(q[:, 2], .455, .465) * (np.abs(q[:, 0]) < .12))
        if sash:
            s_ = (1 - step(np.abs(q[:, 2] - .055), .044, .05)) * (np.abs(q[:, 0]) < rx * 1.3) * (1 - step(dt, .014, .03))
            col = blend(col, sa, s_)
        for i in (0, 1):
            a, m, w = arms[i]
            t = -((P - w) @ unit(w - m))
            near_ = np.linalg.norm(P - w, axis=1) < .13
            col = blend(col, tr, (1 - step(t, .048, .055)) * near_)
        return col
    pts = np.array([P0 - U * .22, N_ + U * .08] + [p for a in arms for p in a])
    lo, hi = pts.min(0) - .24, pts.max(0) + (np.array([.24, .24, .14]) if hem else .14)      # the back of a wide hem needs room too
    cloth_ = paint('cloth', .62, .06, .16)
    cloth_.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value = .35
    mesh_from(jacket, cjac, lo, hi, st, 'jacket', cloth_, E)
    # trousers
    if legs_on and (not skirt or skirtz > .15):
        lc = rgb(legs)
        lk = .6 if skirt else 1.0
        under = hem and U[2] > .95 and all(h_[2] - k[2] > .28 for h_, k, a in leg)

        def trous(P):
            d = ell(P, P0 - U * .06, (.165, .13, .13))
            for h_, k, a in leg:
                e = smin(cap(P, h_, k, .098 * lk, .08 * lk), cap(P, k, a, .08 * lk, .066 * lk), .03)
                e = smin(e, ell(P, a + np.array([0, 0, .035]), (.076 * lk, .076 * lk, .05)), .02)
                d = smin(d, e + wrinkles(P, h_, k, a, .005 if lk == 1 else .001), .03)
            if under:                                                           # nothing of the trousers shows through the shirt
                d = np.maximum(d, P[..., 2] - (P0[2] - hem + .045))
            return np.maximum(d, -(P[..., 2] - .06))
        pts = np.array([P0 + U * .02] + [p for l_ in leg for p in l_])
        lo, hi = pts.min(0) - .2, pts.max(0) + .16
        wc = rgb(wrap) if wrap else None

        def ctr(P):
            col = np.repeat(lc[None], len(P), 0)
            if wrap:
                for h_, k, a in leg:
                    t = np.clip(((P - k) @ (a - k)) / ((a - k) @ (a - k)), 0, 1)
                    col = blend(col, wc, step(t, .4, .43) * (np.linalg.norm(P - k - t[:, None] * (a - k), axis=1) < .12))
            return col
        mesh_from(trous, ctr, lo, hi, st * 1.1, 'trousers', cloth_, E)
    sm, so = mat('shoe' + shoe, shoe, .5, sheen=.2), mat('soles', '#f3ead8', .7)
    for i in (0, 1):
        a = leg[i][2]
        t = unit([(-.18, .18)[i] + .35 * unit(np.array(knees[i], float))[0], -1, 0])
        z = math.atan2(t[0], -t[1])
        F_ = empty('foot', (a[0] + t[0] * .045, a[1] + t[1] * .045, a[2] - .085), (0, 0, z), 1, E)
        sphere('shoe', .082, (0, -.01, .055), sm, (.86, 1.65, .74), parent=F_, seg=24)
        sphere('heel', .07, (0, .065, .07), sm, (.9, .95, 1.0), parent=F_, seg=20)
        lathe('sole', [(0, 0), (.078, 0), (.08, .02), (0, .024)], (0, -.006, .004), so, 28, scale=(.92, 1.74, 1), parent=F_)
    if skirt:
        sk_, tr2 = skirt
        zt = P0[2] + .05

        def skf(u, v):
            a = u * 2 * pi
            w = .165 + .12 * v ** .8
            pl = 1 + .035 * v * math.cos(a * 18) + .015 * math.sin(a * 5) * v
            return (P0[0] + w * pl * math.sin(a), P0[1] - w * .86 * pl * math.cos(a), zt - (zt - skirtz) * v)
        o = grid('skirt', 120, 24, skf, mat('skirt' + sk_, sk_, .55, sheen=.45, bump=.06, bscale=40), parent=E, solid=.012)
        o = grid('skirtb', 120, 5, lambda u, v: tuple((np.array(skf(u, .86 + .1 * v)) - [P0[0], P0[1], 0]) * [1.018, 1.018, 1] + [P0[0], P0[1], 0]), mat('skirtb' + tr2, tr2, .5, sheen=.3), parent=E, solid=.008)
    for i in (0, 1):
        if hands[i] is not None:
            m, w = arms[i][1], arms[i][2]
            d = unit(w - m)
            fist(E, tuple(np.array(hands[i], float)), grips[i], tuple(w), skin, -1 if i == 0 else 1)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)

    def onfront(z, x=0.0, out=.006):
        rx, ry = np.interp(z, tz, tx) * pf, np.interp(z, tz, ty) * pf
        return P0 + fr.T @ np.array([x, -ry * math.sqrt(max(0, 1 - (x / rx) ** 2)) - out, z])
    if buttons:
        for z in (.36, .27, .18):
            for s in (-1, 1):
                tube('frog', [tuple(onfront(z, .008 * s)), tuple(onfront(z + .01, .03 * s)), tuple(onfront(z, .055 * s))], .0065, gold, E, res=4)
            sphere('btn', .0125, tuple(onfront(z, 0, .01)), gold, parent=E, seg=12)
    if sash:                                                                    # hanging ends of the sash
        sm_ = mat('sash' + sash, sash, .5, sheen=.45, bump=.1, bscale=40)
        for k, (x, ln) in enumerate(((.1, .3), (.13, .24))):
            b = onfront(.05, x, .02)
            grid('sashend', 5, 12, lambda u, v: tuple(b + X * ((u - .5) * .055 + .02 * v * (k + .3)) - np.array([0, 0, 1]) * ln * v + Y * (-.02 * math.sin(v * 3.0) - .008 * math.cos(u * 9))), sm_, parent=E, solid=.006, sub=1)
        sphere('sknot', .03, tuple(onfront(.055, .115, .018)), sm_, (1.2, .8, 1), parent=E, seg=16)
    if fur_:                                                                    # a fur collar and cuffs
        fw = furmat('furw', '#e6cfa0', '#fffaf0')
        rg = np.random.default_rng(3)
        N = 2600
        a = rg.uniform(0, 2 * pi, N)
        q = np.stack([.095 * np.sin(a), -.09 * np.cos(a), .465 + rg.normal(0, .012, N) - .02 * np.cos(a)], 1)
        fur('collar', P0 + q @ fr, np.stack([np.sin(a), -np.cos(a), rg.normal(.1, .5, N)], 1) @ fr, .055, fw, E, .0028, 5, (0, 0, -.2), .1, .4, 10, 6)
        for i in (0, 1):
            m, w = arms[i][1], arms[i][2]
            d = unit(w - m)
            s1 = unit(np.cross(d, [.3, .5, .8]))
            s2 = np.cross(d, s1)
            N2 = 1500
            a = rg.uniform(0, 2 * pi, N2)
            n_ = np.cos(a)[:, None] * s1 + np.sin(a)[:, None] * s2
            fur('cufff', w - d * .02 + n_ * .055 + d * rg.normal(0, .012, (N2, 1)), n_ + rg.normal(0, .4, (N2, 3)), .042, fw, E, .0026, 5, (0, 0, -.2), .1, .4, 10, 7)
    hd = dict(skin=skin)
    hd.update(head_)
    c = N_ + U * (.02 + .55 * hs) - Y * .03
    base = Matrix((X, Y, U)).transposed().to_euler()
    keep = Matrix((X, Y, U)).transposed() @ Euler(headrot).to_matrix()
    face(E, tuple(c), tuple(keep.to_euler()), hs, **hd)
    INFO[E.name] = dict(legs=leg, arms=arms, neck=N_, frame=fr)
    return E


if __name__ == '__main__':
    # a sheet for looking at the people: people.py <out.png> <w> <h> <samples> [faces|bodies]
    a = sys.argv
    reset(3)
    goldworld(.7)
    grid('fl', 2, 2, lambda u, v: ((u - .5) * 30, (v - .3) * 30, 0), mat('fl', '#b98f63', .8))
    if a[5] == 'faces':
        for i, kw in enumerate((dict(band='#c3271f', hair='up'), dict(hair='short'), dict(hair='buns', slim=.6), dict(hair='bun', slim=1.0, look=(.2, 0), lady=True), dict(hair='long', slim=1.0, lady=True), dict(hat=('#b3231c', 'w'), hair='short'))):
            face(None, (i * 1.3 - 3.3, 0, 1.2), (0, 0, (-.35, .3, .1, -.5, .2, .2)[i]), 1.0, **kw)
        camera((0, -9, 1.25), (0, 0, 1.2), 42)
    else:
        person((-1.5, 0, 0), .3, hands=((-.28, -.3, 1.25), (.3, -.32, 1.15)), grips=((.3, -.6, .6), (-.3, -.6, .6)), head_=dict(band='#c3271f', hair='up'), legs='#c3271f')
        person((-.5, 0, 0), -.2, .74, hands=((-.1, -.26, 1.0), (.06, -.26, 1.18)), head_=dict(hair='buns', slim=.5), hs=.44, top='#d9738a', trim='#fff0d8', sash=None, skirt=('#b3231c', '#e2a93a'), fur_=True)
        person((.5, 0, 0), .1, .97, hands=((-.1, -.26, 1.0), (.06, -.26, 1.18)), head_=dict(hair='long', slim=1, lady=True), top='#1f7a6a', trim='#e2a93a', sash=None, skirt=('#f0dcb4', '#b3231c'), pattern='#e2a93a', fur_=True)
        person((1.5, 0, 0), -.3, .72, hands=((-.1, -.26, 1.0), (.06, -.26, 1.18)), head_=dict(hat=('#b3231c', 'w')), hs=.45, top='#2d5f9a', fur_=True, sash=None, puff=1.15)
        camera((0, -7, 1.3), (0, 0, .92), 58)
    area((-2.6, -4.6, 5.0), (0, 0, 1), 2.4, 420, '#ffe6c8')
    area((4.4, -2.6, 3.4), (0, 0, 1.0), 2.0, 160, '#ff9a5c')
    area((1.5, 4.4, 5), (0, 0, 1.2), 2.4, 300, '#fff0c8')
    setup(int(a[2]), int(a[3]), int(a[4]), .2)
    render(a[1])
