"""The dancing lion: a round fluffy mask on the raised hands of a dancer, a second dancer under the silk back."""
from people import *

LU = curve([(0, -1.2, .06), (.42, -1.12, .0), (.74, -.82, -.04), (.9, -.42, .0), (.94, -.06, .12)], 13)       # upper lip
LL = curve([(0, -1.06, -.38), (.36, -.99, -.4), (.64, -.72, -.4), (.77, -.33, -.36), (.8, .02, -.24)], 13)     # lower lip
BR = curve([(.1, -.94, .86), (.3, -1.02, 1.04), (.6, -.9, 1.1), (.86, -.56, .98), (.98, -.26, .8)], 12)
LEYE = np.array([.43, -.78, .66])
CH = np.array([.7, -.62, .2])


def f_mask(P):
    P = mir(P)
    d = ell(P, (0, .12, .5), (.96, .88, .8))
    d = smin(d, ell(P, (0, -.55, .16), (.8, .66, .3)), .16)                     # broad flat muzzle
    d = smin(d, ell(P, CH, (.28, .3, .26)), .08)                                # round cheeks
    d = smin(d, cap(P, (0, -1.0, .46), (0, -.66, .92), .15, .12), .12)
    d = smin(d, ell(P, (0, -1.13, .36), (.25, .18, .17)), .05)                  # a round nose
    d = smin(d, ell(P, (.19, -1.1, .3), (.13, .14, .12)), .04)
    d = smax(d, -ell(P, (.13, -1.27, .28), (.05, .08, .04)), .03)
    d = smin(d, chain(P, BR, .1 * np.r_[np.ones(9), .85, .65, .4]), .06)
    d = smax(d, -ell(P, LEYE + [0, -.12, 0], (.31, .34, .29)), .05)
    d = smin(d, chain(P, LU, .088 * np.r_[np.ones(10), .9, .7, .4]), .04)
    d = smax(d, -ell(P, (0, -.36, -.27), (.78, .84, .34)), .05)
    q = P - CH - [.2, -.12, 0]
    r = np.hypot(q[..., 1], q[..., 2])
    d = d - .016 * np.exp(-(r / .25) ** 4) * np.cos(r * 38 - np.arctan2(q[..., 2], q[..., 1]))
    return d


def f_chin(P):
    P = mir(P)
    d = ell(P, (0, -.36, -.46), (.72, .72, .15))
    d = smin(d, chain(P, LL, .08 * np.r_[np.ones(10), .9, .7, .4]), .04)
    return smax(d, -ell(P, (0, -.38, -.32), (.62, .64, .15)), .04)


COL = dict(yellow='#f3b32a', deep='#d9801c', red='#c9322a', teal='#1f8f86', pink='#ef8f9c', white='#fff3dc', mouth='#8f1f2b')


def c_mask(P):
    K = {k: rgb(v) for k, v in COL.items()}
    M = mir(P)
    x, y, z = M.T
    col = np.repeat(K['yellow'][None], len(P), 0)
    col = blend(col, K['deep'], .5 * step(y, -.2, .5))
    # white round the eye, then a teal line
    e = np.linalg.norm((M - (LEYE + [.01, -.02, -.01])) / [1.04, 1.2, .98], axis=1)
    col = blend(col, K['teal'], 1 - step(e, .475, .49))
    col = blend(col, K['white'], 1 - step(e, .43, .445))
    # cheeks: pink with a curl
    q = M - CH - [.2, -.12, 0]
    r = np.hypot(q[:, 1], q[:, 2])
    on = step(x, .72, .8)
    c = np.linalg.norm((M - CH) / [1, 1.1, 1], axis=1)
    col = blend(col, K['pink'], (1 - step(c, .3, .33)) * step(x, .42, .5) * (y < -.3))
    col = blend(col, K['red'], step(np.cos(r * 38 - np.arctan2(q[:, 2], q[:, 1])), .15, .45) * (1 - step(r, .2, .22)) * on)
    # flames on the forehead
    a = np.arctan2(x, z - .3)
    fl = np.abs(np.sin(a * 5 + .4)) * .26
    h = z + .35 * y
    col = blend(col, K['red'], step(h, 1.02 - fl, 1.04 - fl) * (y < .1) * (z > .9))
    col = blend(col, K['teal'], step(h, 1.13 - fl, 1.15 - fl) * (y < .1) * (z > .9))
    b = near(P, dense(BR))
    col = blend(col, K['teal'], (1 - step(b, .115, .135)) * step(z, .7, .76))
    # muzzle: dots over the lip, nose
    for i in range(4):
        p = LU[2 + 2 * i] + [.02, -.0, .17]
        col = blend(col, K['teal'], 1 - step(np.linalg.norm(M - p, axis=1), .075, .09))
    n = np.linalg.norm((M - [0, -1.14, .36]) / [1.6, 1, 1.02], axis=1)
    col = blend(col, K['red'], (1 - step(n, .19, .21)) * step(z, .16, .2))
    col = blend(col, K['mouth'], 1 - step(np.linalg.norm((M - [.13, -1.27, .28]) / [1.2, 1.8, 1], axis=1), .04, .055))
    l_ = near(P, dense(LU))
    col = blend(col, K['red'], 1 - step(l_, .1, .115))
    inn = ell(P, (0, -.36, -.27), (.78, .84, .34)) < .03
    return blend(col, K['mouth'], (inn & (l_ > .085)).astype(float))


def c_chin(P):
    K = {k: rgb(v) for k, v in COL.items()}
    col = np.repeat(K['yellow'][None], len(P), 0)
    l_ = near(P, dense(LL))
    col = blend(col, K['red'], 1 - step(l_, .09, .105))
    inn = ell(P, (0, -.38, -.32), (.62, .64, .15)) < .03
    return blend(col, K['mouth'], (inn & (l_ > .075)).astype(float))


def pompom(c, r, m, parent, n=1700, seed=4):
    rg = np.random.default_rng(seed)
    dv = rg.normal(size=(n, 3))
    dv /= np.linalg.norm(dv, axis=1, keepdims=True)
    fur('pom', dv * r * .15 + np.array(c), dv, r * .9, m, parent, r * .055, 5, (0, 0, -.1), .02, .15, 5, seed)


def mask(loc, rot, scale, jaw=.3, look=(0, 0), detail=1.0, st=.024, parent=None, main='#f3b32a', deep='#d9801c', manes=('fury', 'furw')):
    keep = dict(COL)
    COL.update(yellow=main, deep=deep)
    H = empty('mask', loc, rot, scale, parent)
    J = empty('jaw', (0, .1, -.2), (jaw, 0, 0), 1, H)
    lac = paint('lacquer2', .36, .4, .03)
    mesh_from(f_mask, c_mask, (-1.15, -1.45, -.3), (1.15, 1.1, 1.42), st, 'maskm', lac, H)
    o = mesh_from(f_chin, c_chin, (-1.0, -1.25, -.72), (1.0, .5, -.05), st, 'chin', lac, J)
    o.location = (0, -.1, .2)
    JT = empty('jt', (0, -.1, .2), (0, 0, 0), 1, J)
    COL.update(keep)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    white, iris, black = mat('eyew', '#fbf6ec', .12, coat=1), mat('irisl', '#7a3d14', .12, coat=1), mat('pupil', '#0d0608', .05, coat=1)
    lidm = mat('lidlion', '#c9322a', .34, coat=.4)
    furs = dict(furw=furmat('furw', '#e6cfa0', '#fffaf0'), fury=furmat('furly', '#e08a18', '#ffcf55'), furr=furmat('furr', '#7a1015', '#cf3a2a'), furt=furmat('furt', '#0e5560', '#3fb0a6'), furp=furmat('furp', '#c95a6c', '#ffc2c4'))
    fw = furs['furw']
    for s in (-1, 1):
        e = empty('eye', (LEYE[0] * s, LEYE[1] + .02, LEYE[2]), (0, 0, s * .16), 1, H)
        sphere('ball', .285, (0, 0, 0), white, parent=e, seg=48)
        G = empty('gaze', (0, 0, 0), (-look[1], 0, look[0] - s * .16), 1, e)
        sphere('iris', .19, (0, -.158, 0), iris, (1, .76, 1), parent=G, seg=40)
        sphere('pup', .135, (0, -.196, 0), black, (1, .76, 1), parent=G, seg=32)
        hl = mat('hl', '#ffffff', .2, emit='#ffffff', estr=2.2)
        sphere('hl', .036, (-.065, -.29, .075), hl, parent=G, seg=16)
        sphere('hl', .018, (.06, -.292, -.05), hl, parent=G, seg=12)

        def lid(f0, f1, r=.304):
            def fn(u, v):
                al = (u - .5) * 2 * 1.4
                f = f0 - .12 * math.cos(al) * -1 * .5 + (f1 - f0) * v
                return (r * math.sin(al), -r * math.cos(al) * math.cos(f), r * math.cos(al) * math.sin(f))
            return fn
        up = lid(.66, 2.5)
        grid('lid', 26, 12, up, lidm, parent=e, solid=.03, sub=1)
        grid('lid', 26, 12, lid(-.8, -2.3), lidm, parent=e, solid=.03, sub=1)
        N = int(1500 * detail)                                                  # fluffy lashes
        rg = np.random.default_rng(6)
        u = rg.uniform(.06, .94, N)
        P = np.array([up(a, 0) for a in u]) * 1.05
        fur('lashes', P, P / np.linalg.norm(P, axis=1, keepdims=True) + [0, 0, .75], .17, fw, e, .006, 6, (0, 0, .1), .06, .5, 12, 7)
        # ears on springs
        er = empty('ear', (.86 * s, .02, 1.02), (.15, s * .72, 0), 1, H)

        def ear(u, v, k=1.0):
            a = (u - .5) * 2
            w = .25 * math.sin(pi * min(1, v * .8 + .16)) ** .7 * k
            return (a * w, -.05 + .1 * a * a * k, .56 * v * k)
        grid('ear', 13, 14, ear, mat('earl', '#f3b32a', .5), parent=er, solid=.05, sub=1)
        grid('earin', 13, 14, lambda u, v: tuple(np.array(ear(u, v, .74)) + [0, -.035, .06]), mat('earlin', '#ef8f9c', .6), parent=er, solid=.02, sub=1)
        N = int(1900 * detail)
        v, sd = rg.uniform(0, 1, N), rg.choice([0, 1], N)
        P = np.array([ear(a, b) for a, b in zip(sd, v)])
        fur('earfur', P, np.stack([(sd - .5) * 1.6, rg.normal(0, .3, N), .5 + v], 1), .15, fw, er, .006, 6, (0, 0, -.2), .08, .4, 12, 8)
        tube('spring', [(.4 * s, -.5, 1.2), (.5 * s, -.52, 1.5), (.6 * s, -.62, 1.68)], .02, gold, H)
        pompom((.61 * s, -.63, 1.72), .19, furs['furp'], H, seed=8)
    # mirror on the forehead: it scares the bad luck away
    g = empty('mir', (0, -.72, 1.1), (-.62, 0, 0), 1, H)
    lathe('set', [(0, -.02), (.18, -.02), (.21, .03), (.17, .06), (.15, .045)], (0, 0, 0), gold, 40, (pi / 2, 0, 0), parent=g, cap=False)
    lathe('mirror', [(0, .05), (.155, .05)], (0, 0, 0), mat('mirr', '#dfe9ee', .05, 1.0), 40, (pi / 2, 0, 0), parent=g, cap=False)
    pompom((0, -.42, 1.46), .3, furs['furr'], H, 2600, 5)
    # tongue, flat teeth
    grid('tongue', 13, 16, lambda u, v: ((u - .5) * 2 * .32 * min(1, math.sqrt(max(0, 1 - max(0, v - .6) ** 2 / .1605))), .1 - 1.02 * v, -.4 + .1 * math.sin(v * pi) + .05 * ((u - .5) * 2) ** 2), mat('tonguel', '#e0707c', .35, coat=.5, sss=.2), parent=JT, solid=.06, sub=1)
    tm = mat('toothl', '#fff8e8', .3, coat=.4)
    for s in (-1, 1):
        for i in (0, 1, 2, 3):
            t = curve(LU, 60)[3 + i * 7]
            box('t', (.13, .05, .13), (t[0] * s * .93, t[1] + .06, t[2] - .11), tm, .03, (0, 0, s * (.1 + .25 * i)), H)
    sphere('throat', 1, (0, .3, -.12), mat('throatl', '#4a0d14', .8), (.7, .3, .34), parent=H)
    # fur: along the lips, a short beard, the round mane
    rg = np.random.default_rng(5)

    def along(L_, N, off, d, ln, m, par, seed, rad=.0075, bend=(0, .1, -.35)):
        t = rg.uniform(0, 1, N)
        Q = curve(L_, 90)
        p = Q[(t * 89).astype(int)] + rg.normal(0, .02, (N, 3)) + off
        s = rg.choice([-1, 1], N)
        nrm = np.stack([np.sin(t * 1.45), -np.cos(t * 1.45), np.zeros(N)], 1)
        D = nrm * d[0] + np.array([0, 0, d[1]])
        p = p + nrm * .06
        p[:, 0] *= s
        D[:, 0] *= s
        fur('lipfur', p, D, ln, m, par, rad, 7, bend, .08, .55, 14, seed)
    n = lambda k: int(k * detail)
    along(LU, n(5200), [0, 0, .06], (1.0, .15), .2, fw, H, 11)
    along(LL, n(5200), [0, 0, -.03], (.8, -.55), .2, fw, JT, 12)
    along(BR, n(3800), [0, 0, .07], (.8, .9), .22, fw, H, 13, bend=(0, .1, -.1))
    for k, (rad, y, ln, mm, N, lean) in enumerate(((.98, -.02, .36, manes[1], 9000, .15), (1.02, .16, .5, manes[0], 14000, .4), (1.0, .36, .56, manes[1], 14000, .7), (.95, .6, .6, manes[0], 12000, 1.0))):
        N = n(N)
        a = rg.uniform(-.75, pi + .75, N)
        j = rg.normal(0, .05, (N, 2))
        rr = rad + j[:, 0]
        P = np.stack([rr * np.cos(a), y + j[:, 1], .46 + rr * .86 * np.sin(a)], 1)
        D = np.stack([np.cos(a), np.full(N, lean), np.sin(a)], 1)
        fur('mane%d' % k, P, D, ln, furs[mm], H, .0085, 8, (0, .2, -.3), .08, .55, 22, 7 + k)
    return H


def furlegs(E, detail=1.0, seed=30):
    """Trousers with rings of fur, like the lion's paws."""
    rg = np.random.default_rng(seed)
    y, r_, w = furmat('furly', '#e08a18', '#ffcf55'), furmat('furr', '#7a1015', '#cf3a2a'), furmat('furw', '#e6cfa0', '#fffaf0')
    for h_, k_, a_ in INFO[E.name]['legs']:
        L_ = np.vstack([h_ + (k_ - h_) * t for t in np.linspace(0, 1, 30)] + [k_ + (a_ - k_) * t for t in np.linspace(.03, 1, 30)])
        rr = np.interp(np.linspace(0, 1, 60), [0, .5, 1], [.1, .085, .075])
        for a0, b0, mm, ln in ((.12, .36, y, .1), (.34, .5, w, .1), (.48, .72, y, .1), (.7, .84, r_, .1), (.8, .88, w, .08)):
            N = int(3800 * detail)
            t = rg.uniform(a0, b0, N)
            i = (t * 59).astype(int)
            T_ = unit(a_ - k_) if t.mean() > .5 else unit(k_ - h_)
            s1 = unit(np.cross(T_, [.3, .9, .2]))
            s2 = np.cross(T_, s1)
            a = rg.uniform(0, 2 * pi, N)
            nn = np.cos(a)[:, None] * s1 + np.sin(a)[:, None] * s2
            fur('lg', L_[i] + nn * rr[i][:, None] * .95, nn + T_ * .9, ln, mm, E, .0036, 6, (0, 0, -.6), .05, .55, 14, int(rg.integers(1, 99)))


def cape(E, path, hang, detail=1.0, half=.3, cols=('#f3b32a', '#c9322a', '#1f8f86'), st=1):
    """Silk with painted scales over the backs of both dancers, fur along the hem and across."""
    path = curve(path, 80)
    T, U, R = frames(path)
    S0 = half * pi / 2

    def cloth(u, v):
        i = min(int(v * 79), 78)
        k = v * 79 - i
        P = path[i] * (1 - k) + path[i + 1] * k
        a = (u - .5) * 2
        hg = np.interp(v, np.linspace(0, 1, len(hang)), hang)
        s = abs(a) * (S0 + hg)
        if s < S0:
            x, z = half * math.sin(s / half), half * math.cos(s / half) - half
        else:
            f = s - S0
            x, z = half + .16 * f + .035 * math.sin(v * 34 + (a > 0)) * f / .4, -half - f * .98
        return tuple(P + R[i] * x * (1 if a > 0 else -1) + U[i] * min(z, 0) * (1 if s < S0 else 0) + (np.array([0, 0, 1]) * z if s >= S0 else 0))
    nx, ny = 81, 160
    o = grid('silk', nx, ny, cloth, paint('silkcloth', .4, .15, .1), parent=E, solid=.012)
    n = len(o.data.vertices)
    u, v = (np.arange(n) % nx) / (nx - 1), (np.arange(n) // nx) / (ny - 1)
    Y, Rd, G = [rgb(c) for c in cols]
    gx, gy = u * 7, v * 8 + .5 * (np.floor(u * 7) % 2)
    r = np.hypot((gx % 1) - .5, (gy % 1) - .25)
    col = np.repeat(Y[None], n, 0)
    col = blend(col, Rd, 1 - step(np.abs(r - .52), .05, .1))
    col = blend(col, G, 1 - step(r, .17, .24))
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    fw, fr_ = furmat('furw', '#e6cfa0', '#fffaf0'), furmat('furr', '#7a1015', '#cf3a2a')
    rg = np.random.default_rng(4)
    for j, vv in enumerate(np.linspace(.16, .97, 5)):
        N = int(5200 * detail)
        uu = rg.uniform(0, 1, N)
        P = np.array([cloth(a, min(1, max(0, vv + b))) for a, b in zip(uu, rg.normal(0, .006, N))])
        i = int(vv * 79)
        nrm = P - path[i] + U[i] * half
        nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-6)
        fur('fringe', P, nrm + T[i] * .8, .13, [fw, fr_][j % 2], E, .0036, 7, (0, 0, -.6), .06, .55, 16, j + 2)
    N = int(11000 * detail)
    vv, sd = rg.uniform(0, 1, N), rg.integers(0, 2, N)
    P = np.array([cloth(float(b), a) for a, b in zip(vv, sd)])
    side = np.where(sd[:, None] > 0, 1, -1) * R[(vv * 79).astype(int)]
    fur('hem', P, side * .35 + np.array([0, 0, -1.]), .17, fw, E, .0036, 7, (0, 0, -.2), .06, .55, 18, 20)
    N = int(2600 * detail)
    fur('ltail', path[-1] + rg.normal(0, .03, (N, 3)), rg.normal(0, .35, (N, 3)) + [0, .8, .9], .42, fw, E, .004, 9, (0, .2, -.5), .1, .6, 24, 50)


def lion(loc, rot=0, s=1.0, detail=1.0, st=1.0, look=(0, 0), face_look=(0, 0), jaw=.2, suit=('#c9322a', '#f1c04a'), tilt=(-.13, .06, .1), headrot=(0, 0, 0), backyaw=.3, **kw):
    """Front dancer in a lunge with the mask over the head, back dancer bent under the silk."""
    E = empty('lion', loc, (0, 0, rot), s)
    a = person((0, 0, 0), 0, 1, pelvis=(0, .06, .7), lean=(0, -.06, 1), hands=((-.31, -.12, 1.7), (.31, -.12, 1.7)), elbows=((-1, -.25, -.35), (1, -.25, -.35)), grips=((1, .15, .1), (1, -.15, .1)),
               feet=((-.34, -.26, 0), (.3, .3, 0)), knees=((-.45, -1, 0), (.5, -1, 0)), top=suit[0], trim=suit[1], sash=suit[1], legs='#e9a52a', shoe='#c9322a',
               head_=dict(band=suit[0], hair='up', look=face_look), headrot=headrot, st=.0095 * st, parent=E)
    b = person((0, 1.12, 0), 0, 1, pelvis=(0, .22, .7), lean=(0, -.78, .85), hands=((-.17, -.8, .86), (.17, -.8, .86)), elbows=((-1, 0, -.3), (1, 0, -.3)), grips=((1, 0, 0), (1, 0, 0)),
               feet=((-.27, .02, 0), (.27, .46, 0)), knees=((-.3, -1, 0), (.3, -1, 0)), top=suit[0], trim=suit[1], sash=None, legs='#e9a52a', shoe='#c9322a',
               head_=dict(hair='up', band=suit[0], look=face_look), headrot=(-.62, 0, backyaw), st=.014, parent=E, buttons=False)
    furlegs(a, detail)
    furlegs(b, detail, 31)
    mask((0, -.06, 2.1), tilt, .5, jaw, look, detail, .024 * st, E, **kw)
    cape(E, [(0, .3, 2.4), (0, .52, 2.12), (0, .78, 1.76), (0, 1.12, 1.52), (0, 1.45, 1.3), (0, 1.72, 1.08)], (.1, .16, .1, .2, .24, .12), detail)
    return E


if __name__ == '__main__':
    a = sys.argv
    reset(3)
    goldworld(.7)
    grid('fl', 2, 2, lambda u, v: ((u - .5) * 30, (v - .3) * 30, 0), mat('fl', '#8f6a48', .8))
    if a[5] == 'mask':
        mask((0, 0, 1), (0, 0, -.45), 1, detail=.6, look=(-.1, 0), st=.03)
        camera((-.3, -9, 1.6), (0, 0, 1.45), 80)
    else:
        lion((0, -.3, 0), -.7, detail=.6, look=(-.1, 0), st=1.3)
        camera((-.6, -7, 1.6), (.35, 0, 1.3), 62)
    area((-2.6, -4.6, 5.0), (0, 0, 1), 2.4, 420, '#ffe6c8')
    area((4.4, -2.6, 3.4), (0, 0, 1.0), 2.0, 160, '#ff9a5c')
    area((1.5, 4.4, 5), (0, 0, 1.2), 2.4, 300, '#fff0c8')
    setup(int(a[2]), int(a[3]), int(a[4]), .2)
    render(a[1])
