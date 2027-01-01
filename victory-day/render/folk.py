"""People of the 9th of May: wraps the people of ../../chinese-new-year/render (sculpted from distance fields)
and dresses them: peaked caps, side caps, medals, bows, aprons, framed portraits."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'chinese-new-year', 'render')]
from people import *
import people as PP

DET = float(os.environ.get('DET', '1'))
ST = .0095 if DET >= 1 else .0155
CYR = os.path.join(HERE, 'golos-cyr.ttf')
SKIN = ('#f0bf9e', '#edb793', '#f3c8aa')
FAIR, BROWN, DARK, CHEST, RUST, GREY, WHITE = '#b98a4c', '#5b3520', '#2e1c14', '#7a4322', '#9a4a22', '#a9a49c', '#dcd8d0'
OLIVE, KHAKI, PARADE = '#5d6a3c', '#8a7c50', '#3f5a48'
RED_ = '#b3222a'
GOLDM = dict(rough=.3, metal=.82, bump=.08, bscale=22)


def goldm():
    return mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)


def star(r, d=.02, m=None, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, inner=.42, bv=0):
    """A faceted five-pointed star in the x-z plane, looking at -y."""
    v = [(0, -d, 0), (0, d, 0)]
    for i in range(10):
        a = pi / 2 + i * pi / 5
        q = r if i % 2 == 0 else r * inner
        v.append((q * math.cos(a), 0, q * math.sin(a)))
    f = []
    for i in range(10):
        a, b = 2 + i, 2 + (i + 1) % 10
        f += [(0, a, b), (1, b, a)]
    o = add('star', v, [tuple(reversed(t)) for t in f], m or goldm(), loc=loc, rot=rot, parent=parent)
    return o


def kids(o):
    out = []
    for c in o.children:
        out.append(c)
        out += kids(c)
    return out


def headof(E):
    return [c for c in E.children if c.name.startswith('face')][0]


def chest(E, z, x=0.0, out=.006, puff=1.0):
    """A point on the front of the body, in the person's own space; z from the waist (0) to the neck (.5)."""
    I = PP.INFO[E.name]
    N_, fr = np.array(I['neck']), I['frame']
    P0 = N_ - fr[2] * .5
    tz, tx, ty = TORSO.T
    rx, ry = np.interp(z, tz, tx) * puff, np.interp(z, tz, ty) * puff
    return P0 + fr.T @ np.array([x, -ry * math.sqrt(max(0, 1 - (x / rx) ** 2)) - out, z])


def chestrot(E, x=0.0):
    I = PP.INFO[E.name]
    X, Y, U = I['frame']
    return (Matrix((X, Y, U)).transposed() @ Euler((0, 0, x * 3.4)).to_matrix()).to_euler()


def drop(E, *names):
    for c in kids(E):
        if c.name.split('.')[0] in names:
            bpy.data.objects.remove(c, do_unlink=True)


# ---------- things to wear ----------
def sidehair(H, haircol, low=.14, hi=.3):
    hc = rgb(haircol)

    def side(P):
        q = mir(P)
        d = ell(P, (0, .1, .165), (.487, .507, .462))
        d = smax(d, -ell(q, (0, -.62, -.12), (.425, .5, .5)), .04)
        a = np.arctan2(P[..., 0], -(P[..., 1] - .1))
        d = d + .006 * np.cos(a * 30 + P[..., 2] * 9)
        return smax(smax(d, -(P[..., 2] + low), .04), P[..., 2] - hi, .03)
    mesh_from(side, lambda P: np.repeat(hc[None], len(P), 0), (-.6, -.6, -.35), (.6, .7, .42), ST * 1.3, 'hairs', paint('hairp', .42, .18, .0), H)


def forelock(H, haircol, seed=1):
    m = mat('hairb' + haircol, haircol, .45, coat=.15)
    for k in range(5):
        a0 = .1 + .13 * k
        pts = [PP.oncap(a0 + .22 * t, .62 - .32 * t - .1 * t * t, 1.0 + .05 * math.sin(pi * t)) for t in np.linspace(0, 1, 6)]
        tube('lock', [tuple(p) for p in pts], .05, m, H, radii=[.8, 1, 1, .9, .6, .1])


def sidecap(E, col=OLIVE, haircol=BROWN, tilt=.16, star_=True, lock=True):
    """Pilotka: the soldier's folded side cap, a little to one side."""
    H = headof(E)
    sidehair(H, haircol)
    if lock:
        forelock(H, haircol)
    C = empty('cap', (0, .06, .2), (0, tilt, .0), 1, H)
    m = mat('cap' + col, col, .72, sheen=.35, bump=.12, bscale=60)
    sm = mat('capseam' + col, '#%02x%02x%02x' % tuple(int(int(col[i:i + 2], 16) * .72) for i in (1, 3, 5)), .8)
    n = 73

    def ring(a, z, k):
        # a long narrow boat, pointed at the front and at the back
        r = (abs(math.cos(a)) ** 2.3 / (.60 * k) ** 2.3 + abs(math.sin(a)) ** 2.3 / (.50 * k) ** 2.3) ** (-1 / 2.3)
        return (r * math.sin(a) * (.50 / .50), -r * math.cos(a), z)

    def crown(u, v):
        a = u * 2 * pi
        x, y, z = ring(a, 0, 1)
        t = v ** .9
        top = .44 + .07 * math.cos(a) ** 2 - .05 * (1 - t)
        x *= (1 - t ** 1.9 * .97)
        y *= (1 - .1 * t)
        return (x, y, .02 + (top - .02) * t)
    grid('crown', n, 16, crown, m, parent=C, solid=.02, sub=1)

    def cuff(u, v):
        a = u * 2 * pi
        x, y, z = ring(a, 0, 1.045)
        h = .21 + .085 * abs(math.cos(a)) ** 3
        return (x * (1 - .05 * v), y * (1 - .0 * v), -.02 + h * v)
    grid('cuff', n, 7, cuff, m, parent=C, solid=.028, sub=1)
    tube('edge', [tuple(np.array(cuff(u, 1.0)) * [1.01, 1.01, 1]) for u in np.linspace(0, 1, 41)[:-1]], .012, sm, C, cyclic=True, res=3)
    tube('fold', [(0, -.53, .47), (0, -.3, .47), (0, 0, .445), (0, .3, .47), (0, .5, .47)], .014, sm, C, res=3)
    if star_:
        star(.085, .03, mat('redstar', '#c3262b', .25, coat=.8), (0, -.655, .14), (.08, 0, 0), C)
        star(.1, .018, goldm(), (0, -.648, .14), (.08, 0, 0), C)
    return C


def peaked(E, col=PARADE, band=RED_, haircol=BROWN, s=1.0):
    """The cap of a dress uniform."""
    H = headof(E)
    sidehair(H, haircol, .1, .3)
    C = empty('cap', (0, .05, .27), (-.06, 0, 0), s, H)
    m = mat('cap' + col, col, .6, sheen=.3, bump=.06, bscale=60)
    lathe('band', [(.535, 0), (.55, .01), (.55, .15), (.54, .16)], (0, 0, 0), mat('band' + band, band, .5, sheen=.3), 72, scale=(.97, 1.03, 1), parent=C, cap=False)
    for z in (.008, .155):
        tube('pipe', [(.545 * math.sin(a) * .97, .545 * math.cos(a) * 1.03, z) for a in np.linspace(0, 2 * pi, 41)[:-1]], .012, mat('band' + band, band, .5, sheen=.3), C, cyclic=True, res=3)

    def top(u, v):
        a = u * 2 * pi
        pr = [(.545, .155), (.6, .2), (.675, .27), (.69, .31), (.655, .345), (.45, .36), (.2, .365), (.0, .365)]
        t = v * (len(pr) - 1)
        i = min(int(t), len(pr) - 2)
        r = pr[i][0] + (pr[i + 1][0] - pr[i][0]) * (t - i)
        z = pr[i][1] + (pr[i + 1][1] - pr[i][1]) * (t - i)
        z += .1 * max(0, -math.cos(a) * -1) * (r / .69) if math.cos(a) > 0 else 0
        return (r * math.sin(a) * .98, -r * math.cos(a) * 1.02, z)
    grid('top', 73, 17, top, m, parent=C, sub=1)
    tube('pipe', [tuple(np.array(top(u, 2.6 / 7)) * 1.004) for u in np.linspace(0, 1, 49)[:-1]], .011, mat('band' + band, band, .5, sheen=.3), C, cyclic=True, res=3)

    def visor(u, v):
        a = (u - .5) * 2.1
        r = .54 + .2 * v * math.cos(a * 1.42) ** .8 if abs(a * 1.42) < pi / 2 else .54
        return (r * math.sin(a) * .97, -r * math.cos(a) * 1.03, .02 - .1 * v * max(0, math.cos(a * 1.42)))
    grid('visor', 33, 8, visor, mat('patent', '#14100f', .12, coat=1), parent=C, solid=.016, sub=1)
    tube('cord', [tuple(np.array([.555 * math.sin(a) * .97, -.57 * math.cos(a) * 1.03, .035])) for a in np.linspace(-.95, .95, 13)], .014, goldm(), C, res=4)
    star(.07, .025, goldm(), (0, -.585, .085), (0, 0, 0), C)
    for k in range(5):
        for sd in (-1, 1):
            a = .17 + .1 * k
            sphere('leafb', .02, (sd * .57 * math.sin(a), -.585 * math.cos(a), .05 + .016 * k), goldm(), (1, .5, 1.6), (0, sd * (.9 - .2 * k), 0), seg=10, parent=C)
    return C


def helmet(E, m, haircol=BROWN):
    H = headof(E)
    lathe('helm', [(.60, .2), (.615, .215), (.575, .3), (.55, .42), (.47, .58), (.3, .69), (.12, .73), (0, .735)], (0, .07, 0), m, 64, (-.08, 0, 0), (1, 1.07, 1), parent=H, cap=False)


def moustache(E, col=WHITE):
    H = headof(E)
    c = rgb(col)

    def f(P):
        q = mir(P)
        d = chain(q, curve([(.0, -.5, -.19), (.075, -.505, -.2), (.15, -.47, -.235), (.2, -.43, -.27)], 7), [.03, .042, .044, .038, .028, .016, .006], .02)
        return d + .004 * np.cos(q[..., 0] * 190 + q[..., 2] * 90)
    mesh_from(f, lambda P: np.repeat(c[None], len(P), 0), (-.26, -.6, -.34), (.26, -.36, -.12), .007, 'moust', paint('hairp', .42, .18, .0), H)


def glasses(E, col='#8a5a2c'):
    H = headof(E)
    m = mat('specs' + col, col, .25, coat=.5)
    for s in (-1, 1):
        c = np.array([.168 * s, -.5, .03])
        tube('rim', [tuple(c + [.125 * math.cos(a), .012 * math.cos(a) * s, .11 * math.sin(a)]) for a in np.linspace(0, 2 * pi, 25)[:-1]], .0135, m, H, cyclic=True, res=4)
        tube('arm', [tuple(c + [.125 * s, .012, .02]), (.42 * s, -.3, .05), (.475 * s, -.02, .04)], .012, m, H, res=4)
    tube('br', [(-.045, -.5, .045), (0, -.515, .06), (.045, -.5, .045)], .012, m, H, res=4)


def bow(parent, loc, s=.2, m=None, rot=(0, 0, 0)):
    """A big soft school bow of several loops."""
    m = m or mat('bowm', '#fbf8f2', .55, sheen=.5, sss=.1, bump=.08, bscale=60)
    B = empty('bow', loc, rot, s, parent)
    for ring, (n, r, l) in enumerate(((6, .55, 1.0), (5, .45, .7))):
        for k in range(n):
            a = 2 * pi * k / n + ring * .4

            def loop(u, v, a=a, r=r, l=l):
                t = u * pi * 1.0
                w = (v - .5) * .62 * (.35 + .65 * math.sin(t))
                x = l * math.sin(t) * .95 * (1 if u < .5 else 1)
                z = r * .55 * (math.cos(t)) * math.sin(t) + .1 * math.sin(v * 7)
                return (x * math.cos(a) - w * math.sin(a), z - .15 - .22 * ring, x * math.sin(a) + w * math.cos(a))
            grid('lp', 15, 6, loop, m, parent=B, solid=.03, sub=1)
    sphere('kn', .2, (0, -.3, 0), m, parent=B, seg=16)
    return B


def pigtails(E, haircol, bows=True, long_=True):
    """Two tails with white bows."""
    H = headof(E)
    hc = rgb(haircol)

    def f(P):
        q = mir(P)
        pts = curve([(.44, .12, .3), (.6, .12, .28), (.68, .08, .0), (.62, .0, -.3 if long_ else -.1)], 8)
        d = chain(q, pts, [.08, .12, .145, .15, .14, .115, .08, .02], .04)
        return d + .01 * np.cos(np.arctan2(q[..., 1] - .08, q[..., 0] - .62) * 8 + q[..., 2] * 9)
    mesh_from(f, lambda P: np.repeat(hc[None], len(P), 0), (-.9, -.2, -.5), (.9, .4, .5), ST * 1.2, 'tails', paint('hairp', .34, .35, .0), H)
    if bows:
        for s in (-1, 1):
            bow(H, (.5 * s, .05, .36), .3, rot=(.15, 0, -.5 * s))


def collar(E, m, s=1.0):
    """A turned-down shirt collar."""
    H = headof(E)
    I = PP.INFO[E.name]
    X, Y, U = I['frame']
    c = np.array(I['neck']) - U * .045
    Q = empty('col', tuple(c), tuple(Matrix((X, Y, U)).transposed().to_euler()), s, E)
    for sd in (-1, 1):
        def fn(u, v, sd=sd):
            a = u * pi * .97
            r = .083 + .05 * v
            z = .035 - .055 * v ** 1.2 - .03 * v * (1 - u) ** 3
            x = r * math.sin(a) * sd + sd * .012 * (1 - u) ** 4
            y = -(r + .012) * math.cos(a) * (1 + .12 * v * (1 - u) ** 2)
            return (x, y, z)
        grid('cl', 22, 6, fn, m, parent=Q, solid=.009, sub=1)


def buttons(E, n=4, z0=.1, z1=.4, m=None, x=0.0, r=.012):
    for z in np.linspace(z0, z1, n):
        sphere('btn', r, tuple(chest(E, z, x, .004)), m or goldm(), (1, .6, 1), parent=E, seg=14)


def belt(E, col='#6b3d22', z=.055):
    b = box('buckle', (.07, .016, .055), tuple(chest(E, z, 0, .022)), goldm(), .006, tuple(chestrot(E)), E)
    star(.02, .01, goldm(), tuple(chest(E, z, 0, .034)), tuple(chestrot(E)), E)
    return b


RIB = [('#b3222a', '#e8c35a'), ('#2f5aa8', '#f2efe6'), ('#3f7d4f', '#e8c35a'), ('#b3222a', '#4b7fc0'), ('#7a3b7a', '#e8c35a')]


def medal(parent, loc, rot, k=0, s=1.0, kind=0):
    """A pentagonal ribbon block with a medal under it."""
    M = empty('medal', loc, rot, s, parent)
    a, b = RIB[k % len(RIB)]
    w, h = .024, .03
    add('rb', [(-w, 0, h), (w, 0, h), (w, 0, 0), (0, 0, -.016), (-w, 0, 0), (-w, -.006, h), (w, -.006, h), (w, -.006, 0), (0, -.006, -.016), (-w, -.006, 0)],
        [(5, 9, 8, 7, 6), (0, 1, 2, 3, 4)] + [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)], mat('rib' + a, a, .6, sheen=.3), parent=M)
    box('st', (.016, .002, .036), (0, -.0072, .012), mat('rib' + b, b, .6, sheen=.3), 0, parent=M)
    if kind == 0:
        lathe('disc', [(0, 0), (.0235, 0), (.0255, .002), (.0255, .005), (.022, .0065), (.0215, .005), (0, .005)], (0, 0, -.043), goldm(), 32, (pi / 2, 0, 0), parent=M)
        star(.016, .004, goldm(), (0, -.005, -.043), (0, 0, 0), M)
    else:
        star(.033, .01, mat('enamel', '#b81f28', .18, coat=1), (0, -.004, -.046), (0, 0, 0), M)
        star(.04, .006, goldm(), (0, -.002, -.046), (0, pi / 5, 0), M)
        sphere('c', .009, (0, -.012, -.046), goldm(), (1, .5, 1), parent=M, seg=14)
    return M


def medals(E, rows=((.37, 4), (.27, 3)), right=True, s=1.15, puff=1.0):
    """Medals on the wearer's left, orders on the right."""
    k = 0
    for z, n in rows:
        for i in range(n):
            x = .035 + .034 * s * i
            medal(E, tuple(chest(E, z, x, .008, puff)), tuple(chestrot(E, x)), k, s, 0)
            k += 1
    if right:
        for i in range(2):
            x = -.055 - .068 * i
            p = chest(E, .33 - .02 * i, x, .012, puff)
            star(.032, .012, mat('enamel', '#b81f28', .18, coat=1), tuple(p + [0, -.006, 0]), tuple(chestrot(E, x)), E)
            star(.038, .008, goldm(), tuple(p), tuple((Matrix.Rotation(0, 3, 'X') @ chestrot(E, x).to_matrix() @ Euler((0, pi / 5, 0)).to_matrix()).to_euler()), E)


def apron(E, col='#f6efe0', trim='#c9484a', z1=.0, ln=.42):
    """A kitchen apron over the skirt or trousers."""
    I = PP.INFO[E.name]
    N_, fr = np.array(I['neck']), I['frame']
    P0 = N_ - fr[2] * .5
    m, t = mat('apron' + col, col, .65, sheen=.3, bump=.1, bscale=40), mat('aprt' + trim, trim, .6, sheen=.3)

    def sk(u, v):
        a = (u - .5) * 2.5
        r = .175 + .122 * v ** .8
        return tuple(P0 + np.array([r * math.sin(a), -r * .88 * math.cos(a) - .006, .06 - ln * v + .012 * math.cos(a * 7) * v]))
    grid('ap', 41, 14, sk, m, parent=E, solid=.008, sub=1)
    grid('apt', 41, 3, lambda u, v: tuple(np.array(sk(u, .88 + .07 * v)) + [0, -.007, 0]), t, parent=E, solid=.006, sub=1)

    def bib(u, v):
        x = (u - .5) * (.27 - .05 * v)
        return tuple(chest(E, .06 + .3 * v, x, .016))
    grid('bib', 15, 12, bib, m, parent=E, solid=.007, sub=1)
    for s in (-1, 1):
        tube('strap', [tuple(chest(E, .36, .1 * s, .016)), tuple(chest(E, .43, .09 * s, .016)), tuple(N_ + fr.T @ np.array([.085 * s, -.02, .0]))], .012, m, E, res=3)
    tube('tie', [tuple(P0 + fr.T @ np.array([.176 * math.sin(a), -.153 * math.cos(a), .055])) for a in np.linspace(0, 2 * pi, 25)[:-1]], .012, t, E, cyclic=True, res=3)


def kerchief(E, col='#d98a94', dots='#fbf3e6'):
    """A scarf tied under the chin: an old lady's or a cook's."""
    H = headof(E)
    c, d_ = rgb(col), rgb(dots)

    def f(P):
        q = mir(P)
        d = ell(P, (0, .1, .155), (.535, .55, .51))
        d = smin(d, ell(P, (0, .38, -.12), (.33, .24, .36)), .12)
        d = smax(d, -ell(q, (0, -.66, -.06), (.42, .56, .56)), .05)
        d = smax(d, -(P[..., 2] + .5 - .5 * np.clip(-P[..., 1], -.3, .6)), .05)
        a = np.arctan2(P[..., 0], -(P[..., 1] - .1))
        d = d + .006 * np.sin(a * 11 + P[..., 2] * 9) * np.clip(.4 - P[..., 2], 0, 1)
        k = chain(q, [(.43, -.14, -.2), (.28, -.32, -.45), (.05, -.42, -.54)], [.05, .05, .045], .03)
        return smin(d, k, .05)

    def col_(P):
        out = np.repeat(c[None], len(P), 0)
        g = np.stack([np.arctan2(P[:, 0], -(P[:, 1] - .1)) * 4.2, P[:, 2] * 8.5], 1)
        g[:, 0] += .5 * (np.floor(g[:, 1]) % 2)
        r = np.hypot(g[:, 0] - np.floor(g[:, 0]) - .5, g[:, 1] - np.floor(g[:, 1]) - .5)
        return blend(out, d_, 1 - step(r, .14, .2))
    mesh_from(f, col_, (-.68, -.6, -.68), (.68, .8, .76), ST * 1.25, 'kerch', paint('cloth', .62, .06, .16), H)
    for s in (-1, 1):
        grid('end', 5, 8, lambda u, v, s=s: (s * (.02 + .12 * v) + (u - .5) * (.05 + .1 * v), -.45 - .03 * math.sin(v * 3), -.55 - .22 * v), mat('kend' + col, col, .6, sheen=.3), parent=H, solid=.02, sub=1)
    sphere('kn', .055, (0, -.45, -.55), mat('kend' + col, col, .6, sheen=.3), parent=H, seg=16)


# ---------- dressing ----------
def folk(loc, rot=0, s=1.0, top='#4f7fb0', trim=None, smile=1.0, calm=False, hair='short', haircol=BROWN, skin=0, look=(0, 0), lady=False, old=0.0, eye='#4a2413', slim=0.0,
         hs=.36, lids=.26, collar_=None, btn=0, brow=0.0, lip='#c0564e', belt_=None, face_=None, **kw):
    """A person in European clothes."""
    hd = dict(hair=hair, haircol=haircol, smile=smile, calm=calm, look=look, slim=slim, lady=lady, old=old, eye=eye, flowers=False, lids=lids, brow=brow, lip=lip)
    hd.update(face_ or {})
    kw.setdefault('hem', .012 if kw.get('skirt') else .15)
    kw.setdefault('elbows', ((-.75, .55, -.5), (.75, .55, -.5)))
    E = person(loc, rot, s, top=top, trim=trim or top, sash=belt_, buttons=False, head_=hd, hs=hs, skin=SKIN[skin % 3] if isinstance(skin, int) else skin, st=kw.pop('st', ST), **kw)
    if belt_:
        drop(E, 'sashend', 'sknot')
        belt(E)
    if collar_:
        collar(E, mat('collar' + collar_, collar_, .6, sheen=.3, bump=.05, bscale=60))
    if btn:
        buttons(E, btn, m=mat('btnw', '#f7f1e4', .3, coat=.5))
    return E


def soldier(loc, rot=0, s=1.0, haircol=BROWN, cap_='peak', top=PARADE, legs='#2f4438', medals_=True, **kw):
    """Dress uniform: closed collar, gold buttons, belt, white gloves."""
    kw.setdefault('calm', True)
    kw.setdefault('smile', .6)
    E = folk(loc, rot, s, top=top, trim=top, haircol=haircol, hair=None, belt_='#e9dfc8' if cap_ == 'peak' else '#6b3d22', legs=legs, shoe='#15110f', hs=kw.pop('hs', .33), **kw)
    buttons(E, 4, .13, .42)
    for sd in (-1, 1):                                                   # shoulder boards
        I = PP.INFO[E.name]
        N_, (X, Y, U) = np.array(I['neck']), I['frame']
        p = N_ - U * .052 + X * .125 * sd
        box('board', (.1, .055, .012), tuple(p), goldm() if cap_ == 'peak' else mat('bd', '#7a2430', .6), .004, tuple((Matrix((X, Y, U)).transposed() @ Euler((0, sd * .34, 0)).to_matrix()).to_euler()), E)
    if medals_:
        medals(E, ((.34, 3),), False, 1.0)
    if cap_ == 'peak':
        peaked(E, top, RED_, haircol)
    elif cap_ == 'side':
        sidecap(E, top, haircol)
    return E


def clone(E, loc, rot, s=None):
    """The same person again (shares the meshes)."""
    def cp(o, par):
        c = o.copy()
        bpy.context.collection.objects.link(c)
        if par:
            c.parent = par
            c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        for k in o.children:
            cp(k, c)
        return c
    c = cp(E, None)
    c.location, c.rotation_euler = loc, (0, 0, rot)
    if s:
        c.scale = (s,) * 3
    return c


# ---------- old photographs ----------
PORTRAITS = os.environ.get('PORTRAITS', os.path.join(HERE, 'portraits'))


def photo(n, w=.3, h=.38, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, frame='#6e4426', s=1.0, pole=0):
    """A framed portrait of a soldier; the middle of the lower edge is its origin."""
    F_ = empty('photo', loc, rot, s, parent)
    wd = wood('frw' + frame, frame, '#3f2414', coat=.4)
    b = .03
    bars('fr', [((0, 0, b / 2), (w, .028, b)), ((0, 0, h - b / 2), (w, .028, b)), ((-w / 2 + b / 2, 0, h / 2), (b, .028, h)), ((w / 2 - b / 2, 0, h / 2), (b, .028, h))], wd, F_, .006)
    bars('fg', [((0, -.013, b + .004), (w - 2 * b, .01, .008)), ((0, -.013, h - b - .004), (w - 2 * b, .01, .008)), ((-w / 2 + b + .004, -.013, h / 2), (.008, .01, h - 2 * b)), ((w / 2 - b - .004, -.013, h / 2), (.008, .01, h - 2 * b))], goldm(), F_)
    m = imgmat('port%d' % n, os.path.join(PORTRAITS, 'portrait%d.png' % n), .35, coat=.5)
    a, c = w / 2 - b, h / 2 - b
    o = add('pic', [(-a, -.008, b), (a, -.008, b), (a, -.008, h - b), (-a, -.008, h - b)], [(0, 1, 2, 3)], m, parent=F_)
    uv = o.data.uv_layers.new()
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = q
    box('back', (w - .01, .012, h - .01), (0, .012, h / 2), mat('fback', '#8a6a48', .8), 0, parent=F_)
    if pole:
        tube('pole', [(0, .02, .05), (0, .02, -pole)], .012, wd, F_, res=4)
    return F_
