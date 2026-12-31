"""Paragraph 3, the parade: dragons, a lion in a colourful costume, drums, lanterns on sticks."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *
from cover import street


def lion(loc, rot=0, s=1.0, detail=.6, jaw=.3):
    """The dancing lion: a big head, a body of silk with fur fringes, furry trousers."""
    E = empty('lion', loc, (0, 0, rot), s)
    head((0, -.55, 1.95), (.1, 0, .34), .82, jaw=jaw, look=(.1, 0), detail=detail, style='lion', parent=E)
    path = curve([(0, -.1, 1.95), (.05, .7, 2.02), (.12, 1.5, 1.92), (.1, 2.3, 1.98), (0, 2.85, 1.72)], 60)
    red, gol, wh = furmat('furr', '#7a1015', '#cf3a2a'), furmat('fury', '#d98a12', '#ffd866'), furmat('furw', '#e6cfa0', '#fffaf0')
    T, U, R = frames(path)

    def cloth(u, v):
        i = min(int(v * 59), 58)
        k = v * 59 - i
        P = path[i] * (1 - k) + path[i + 1] * k
        a = (u - .5) * 2 * 1.32 * pi / 1.6
        w = .72 * (1 - .22 * v ** 3) * (1 + .03 * math.sin(v * 40))
        x, z = w * math.sin(a) * (1 + .18 * abs(math.sin(a))), .62 * math.cos(a)
        z -= .12 * max(0, abs(a) - 1.2)
        q = P + R[i] * x + U[i] * z
        return tuple(q)
    o = grid('silk', 60, 140, cloth, paint('silkcloth', .42, .15, .12), parent=E, solid=.03)
    n = len(o.data.vertices)
    u, v = (np.arange(n) % 60) / 59, (np.arange(n) // 60) / 139
    Y, Rd, G = [np.array(srgb(c)[:3]) for c in ('#eda72a', '#b3231c', '#1f7a6a')]
    gx, gy = u * 12, v * 16 + .5 * (np.floor(u * 12) % 2)
    r = np.hypot((gx % 1) - .5, (gy % 1) - .2)
    col = np.repeat(Y[None], n, 0)
    col = blend(col, Rd, (1 - step(np.abs(r - .52), .05, .1)))
    col = blend(col, G, (1 - step(r, .16, .22)))
    at = o.data.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    rg = np.random.default_rng(4)
    for j, vv in enumerate(np.linspace(.12, .98, 6)):        # fringes across the back
        N = int(5200 * detail)
        uu = rg.uniform(.0, 1, N)
        P = np.array([cloth(a, min(1, max(0, vv + b))) for a, b in zip(uu, rg.normal(0, .006, N))])
        i = int(vv * 59)
        nrm = P - path[i]
        nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
        fur('fringe', P, nrm + T[i] * .9, .27, [wh, red][j % 2], E, .006, 7, (0, 0, -.5), .05, .6, 18, j + 2)
    N = int(9000 * detail)                                     # hem
    vv, sd = rg.uniform(0, 1, N), rg.integers(0, 2, N)
    P = np.array([cloth(float(b), a) for a, b in zip(vv, sd)])
    fur('hem', P, np.stack([(sd - .5) * .8, np.zeros(N), np.full(N, -1.)], 1), .3, wh, E, .006, 7, (0, 0, -.2), .05, .6, 18, 20)
    # legs
    boot, sole = mat('boot', '#b3231c', .4, coat=.4), mat('soles', '#f3ead8', .7)
    for x, y, ln, kn in ((-.36, .15, -.3, -.16), (.38, -.05, -.1, -.12), (-.34, 2.35, .2, .1), (.36, 2.05, .05, .02)):
        L_ = curve([(x, y, 1.6), (x * 1.1, y + kn, 1.0), (x * 1.05, y + ln * .5, .5), (x * 1.05, y + ln * .4, .16)], 40)
        rr = np.interp(np.linspace(0, 1, 40), [0, .5, .85, 1], [.23, .22, .2, .13])
        tube('leg', [tuple(p) for p in L_[::3]], 1, mat('trous', '#e49a22', .7, sheen=.4), E, radii=list(rr[::3]))
        for k, (a0, b0, mm) in enumerate(((.1, .42, gol), (.4, .68, red), (.64, .92, wh))):
            N = int(3600 * detail)
            t = rg.uniform(a0, b0, N)
            a = rg.uniform(0, 2 * pi, N)
            i = (t * 39).astype(int)
            nn = np.stack([np.cos(a), np.sin(a), np.zeros(N)], 1)
            fur('lg', L_[i] + nn * rr[i][:, None], nn + [0, 0, -.8], .17, mm, E, .006, 6, (0, 0, -.7), .05, .6, 16, 30 + k)
        q = L_[-1]
        sphere('boot', .16, (q[0], q[1] - .07, .13), boot, (.85, 1.5, .8), parent=E)
        lathe('sole', [(0, 0), (.15, 0), (.15, .05), (0, .05)], (q[0], q[1] - .07, 0), sole, 32, scale=(.88, 1.52, 1), parent=E)
    N = int(3000 * detail)
    fur('tail', path[-1] + rg.normal(0, .05, (N, 3)) + [0, .05, .35], rg.normal(0, .4, (N, 3)) + [0, .7, 1.0], .75, wh, E, .007, 9, (0, .2, -.5), .1, .6, 24, 50)
    return E


def onpole(loc, kind, h=2.1, lean=(0, 0), s=1.0, light=6):
    """A lantern on a stick."""
    E = empty('pole', loc, (lean[0], lean[1], 0), 1)
    tube('stick', [(0, 0, 0), (0, 0, h * .6), (0, 0, h)], .022, wood('bamb', '#dcb868', '#b98f45', axis='z'), E)
    if kind == 'fish':
        def f(P):
            x, y, z = P[..., 0], P[..., 1], P[..., 2]
            w = np.interp(x, [-.42, -.3, -.05, .22, .36], [.03, .15, .2, .09, .04])
            d = (np.hypot(y / .72, z) - w) * .7
            t = np.maximum(np.maximum(np.abs(z) - (.04 + np.clip(x - .3, 0, 1) * .75), np.abs(y) - .02), np.abs(x - .43) - .14)
            d = smin(d, t, .03)
            d = smin(d, np.maximum(np.maximum(np.abs(z - .22) - .07, np.abs(y) - .015), np.abs(x + .02) - .16), .02)
            return d + .006 * np.cos(x * 50) * np.cos(z * 50)
        m = glow('fishl', '#ff9a2c', '#d8380f', .75)

        def col(P):
            return np.ones((len(P), 3))
        o = mesh_from(f, col, (-.5, -.2, -.4), (.62, .2, .4), .014, 'fishl', m, E)
        o.location = (0, 0, h + .12)
        o.scale = (s,) * 3
        for q in (-1, 1):
            sphere('ey', .045 * s, (-.27 * s, q * .1 * s, h + .12 + .04 * s), mat('eyew', '#fbf6ec', .12, coat=1), parent=E, seg=16)
            sphere('ep', .025 * s, (-.285 * s, q * .125 * s, h + .12 + .04 * s), mat('pupil', '#0d0608', .05, coat=1), parent=E, seg=12)
    elif kind == 'lotus':
        for ring_, (n, r, tilt, c) in enumerate(((10, .3, 1.15, '#ff6f91'), (9, .27, .75, '#ff8aa6'), (7, .22, .38, '#ffb3c0'))):
            m = glow('lot%d' % ring_, '#ffc890', c, .6)
            for k in range(n):
                def pet(u, v, r=r):
                    w = math.sin(pi * min(.97, v * .85 + .12)) ** .8 * .34
                    x = (u - .5) * 2 * w
                    return (x * r, -.04 - v * r * math.sin(tilt) - .0, v * r * math.cos(tilt) + .25 * r * v * v + 1.2 * x * x * r)
                grid('pt', 7, 9, pet, m, parent=E, loc=(0, 0, h), rot=(0, 0, 2 * pi * k / n + ring_ * .3), sub=1, scale=None) if False else grid('pt', 7, 9, pet, m, parent=E, loc=(0, 0, h), rot=(0, 0, 2 * pi * k / n + ring_ * .3), sub=1)
        sphere('core', .07, (0, 0, h + .1), emis('lc', '#ffd070', 2.5), parent=E, seg=20)
    else:
        tube('arm', [(0, 0, h), (0, -.12, h + .1), (0, -.3, h + .05)], .016, mat('latt', '#7c231c', .45, coat=.3), E)
        inst(kind, (0, -.3, h + .05), (0, 0, .3), s, E)
    if light:
        bpy.context.view_layer.update()
        p = E.matrix_world @ Vector((0, -.35, h + .1))
        point(tuple(p), light, '#ffa050', .15)
    return E


def emis(name, c, s):
    return mat(name, c, .5, emit=c, estr=s)


def scene(det):
    street(lit=.9, lamp=.8, pt=9)
    gate((0, 18.5, 0), 0, scale=1.12)
    cloud((-6, 58, 24), 2.4)
    cloud((16, 60, 31), 2.8, -1)
    scraps(900, 4.2, -6, 12, 5)
    # the red dragon
    loc, rot = (2.55, 3.3, 3.35), (.12, .0, -.42)
    head(loc, rot, 1.0, jaw=.42, look=(-.2, -.1), detail=.8 * det)
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    a, b = M @ Vector((0, .35, .3)), M @ Vector((0, 1.7, .35))
    body([tuple(a), tuple(b), (3.7, 6.8, 5.0), (3.3, 9.6, 7.4), (1.0, 11.6, 8.7), (-1.7, 11.8, 8.4), (-3.6, 10.6, 7.0), (-4.0, 9.0, 6.4), (-3.2, 7.8, 7.0), (-2.2, 7.6, 7.9)], .8, detail=.8 * det, m=900)
    # the jade dragon further down the street
    loc, rot = (-.25, 8.0, 3.35), (.05, 0, .12)
    head(loc, rot, .78, jaw=.3, look=(.1, 0), detail=.45 * det, style='jade', step_=.032)
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(.78, 4)
    a, b = M @ Vector((0, .35, .3)), M @ Vector((0, 1.7, .35))
    body([tuple(a), tuple(b), (-.9, 11.4, 4.6), (-2.6, 13, 5.8), (-1.6, 15.4, 6.6), (1.2, 16.4, 5.6), (3, 17, 4.4)], .62, detail=.4 * det, m=600, style='jade')
    lion((.62, .55, 0), -.92, .84, .8 * det)
    drum((2.62, -.95, 0), .56, .72, .3)
    drum((3.7, .9, 0), .5, .62, .9)
    rnd = lantern(.24, .8, tag='p')
    rnd.location = (0, 0, -50)
    for x, y, k, h, l in ((-.98, 1.6, 'lotus', 2.35, .05), (-1.75, 2.9, 'fish', 2.7, -.06), (-2.7, 3.8, rnd, 2.7, .04), (3.3, -.05, 'fish', 1.95, .04), (4.0, 1.9, rnd, 2.2, -.03), (-3.3, 5.6, 'lotus', 2.7, .03), (1.75, 5.2, 'lotus', 2.0, .05)):
        onpole((x, y, 0), k, h, (.03, l), 1.05)


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(3)
    scene(float(os.environ.get('DET', '1')))
    goldworld(.5)
    sun((.45, .75, -.35), 1.2, '#ffd09a', 8)
    area((-2.6, -4.6, 5.0), (1.2, .8, 1.7), 2.4, 620, '#ffd9ae')
    area((5.4, -2.6, 3.4), (2.2, 1.6, 2.0), 2.0, 260, '#ff9a5c')
    area((1.5, 6.4, 7.6), (1.6, 2.6, 2.6), 2.4, 420, '#fff0c8')
    camera((-1.0, -6.6, 1.75), (-.55, 4, 2.55), 27, focus=(1.2, .2, 1.8), fstop=3.2, shift=(-.05, .0))
    setup(w, h, spp, .2)
    print('build', time.time() - t)
    render(out, alpha=True)
    print('all', time.time() - t)
