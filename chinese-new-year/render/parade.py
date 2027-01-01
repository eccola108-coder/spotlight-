"""Paragraph 3, the parade: lion dancers in a colourful costume, a drummer, people with lanterns, a big dragon carried on poles."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lion import *
from cover import street


def onpole(loc, kind, h=2.1, lean=(0, 0), s=1.0, light=6, parent=None, r=.022):
    """A lantern on a stick."""
    E = empty('pole', loc, (lean[0], lean[1], 0), 1, parent)
    tube('stick', [(0, 0, 0), (0, 0, h * .6), (0, 0, h)], r, wood('bamb', '#dcb868', '#b98f45', axis='z'), E)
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


def carrier(loc, rot, s, kind, h=1.55, lean=(.1, 0), ls=.8, light=5, st=1.0, step_=.2, side=1, **kw):
    """Somebody walking with a lantern on a stick; the stick runs through both hands."""
    base = np.array([.02 * side, -.27, .82])
    ax = np.array(Euler((lean[0], lean[1], 0)).to_matrix() @ Vector((0, 0, 1)))
    lo, hi = base + ax * .16, base + ax * .36
    hd = (hi, lo) if side > 0 else (lo, hi)
    E = person(loc, rot, s, hands=(tuple(hd[0]), tuple(hd[1])), grips=(tuple(ax), tuple(ax)), elbows=((-1, .1, -.7), (1, .1, -.7)),
               feet=((-.1, -step_, 0), (.1, step_ * .8, 0)), pelvis=(0, 0, .81), st=.0095 * st, **kw)
    onpole(tuple(base), kind, h, lean, ls, light, E, .016)
    return E


def bearer(loc, rot, top, st=1.5, ph=1, look=(0, 0), headrot=(-.12, 0, 0), top_='#1f8f86', trim='#f1c04a'):
    """Carries the dragon: top = height of the end of the pole over the street."""
    E = person(loc, rot, 1, hands=((-.08, -.24, 1.02), (.06, -.25, 1.32)), grips=((0, 0, 1), (0, 0, 1)), elbows=((-1, .1, -.6), (1, .1, -.4)),
               feet=((-.13, -.2 * ph, 0), (.13, .2 * ph, 0)), top=top_, trim=trim, sash='#c9322a', legs='#f0ddb4', wrap='#1f8f86', head_=dict(band='#c9322a', hair='up', st=.016, look=look), headrot=headrot, st=.0095 * st, buttons=False)
    tube('pole', [(0, -.25, .8), (0, -.25, 1.6), (0, -.25, top)], .034, mat('latt', '#7c231c', .45, coat=.3), E)
    return E


def drummer(loc, rot, s=1.0, st=1.0):
    E = empty('drummer', loc, (0, 0, rot), s)
    drum((0, -.5, -.06), .43, .5, .4, E, sticks=False)
    up, dn = np.array([-.4, -.24, 1.68]), np.array([.24, -.4, 1.24])
    a1, a2 = unit([.42, -.25, .8]), unit([-.45, -.5, -.5])
    p = person((0, 0, 0), 0, 1, hands=(tuple(up), tuple(dn)), grips=(tuple(a1), tuple(a2)), elbows=((-1, .1, -.35), (1, .2, -.4)), lean=(.05, -.06, 1), turn=.12,
               feet=((-.2, .02, 0), (.2, .06, 0)), top='#f0ddb4', vest='#c9322a', trim='#f1c04a', sash='#1f8f86', legs='#2f5d66', head_=dict(band='#1f8f86', hair='up', look=(-.05, -.12)),
               headrot=(.02, .06, -.12), st=.0095 * st, parent=E)
    rb = mat('ribbon', '#c3271f', .5, sheen=.4)
    for g, a in ((up, a1), (dn, a2)):
        tube('stick', [tuple(g - a * .09), tuple(g + a * .14), tuple(g + a * .34)], .019, mat('stickr', '#8f2a1c', .4, coat=.4), E, radii=[1, 1, .9])
        sphere('knob', .038, tuple(g + a * .36), mat('knobw', '#fff0d2', .6, sheen=.5), parent=E, seg=16)
        for k in (-1, 1):
            q = g - a * .09
            tube('rib', [tuple(q), tuple(q + [.05 * k, .05, -.05]), tuple(q + [.09 * k, .1, -.17]), tuple(q + [.07 * k, .15, -.3])], .011, rb, E, res=3)
    return E


def scene(det):
    st = 1.0 if det > .7 else 1.6
    street(lit=.9, lamp=.8, pt=9)
    gate((0, 18.5, 0), 0, scale=1.12)
    cloud((-6, 58, 24), 2.4)
    cloud((16, 60, 31), 2.8, -1)
    scraps(900, 4.2, -6, 12, 5)
    # one big dragon, carried on poles down the street
    loc, rot = (2.75, 5.3, 4.95), (.14, .0, -.34)
    head(loc, rot, .88, jaw=.36, look=(-.12, -.2), detail=.75 * det, step_=.026 * min(st, 1.3))
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(.88, 4)
    a, b = M @ Vector((0, .35, .3)), M @ Vector((0, 1.7, .35))
    way = [tuple(a), tuple(b), (3.0, 9.0, 6.6), (1.9, 10.9, 7.6), (.1, 11.6, 7.2), (-1.4, 11.3, 5.9), (-2.7, 10.7, 5.5), (-3.9, 10.6, 6.6), (-4.5, 11.5, 7.9), (-3.7, 12.7, 8.6), (-2.6, 13.0, 8.8)]
    body(way, .7, detail=.7 * det, m=900)
    for x, y, top, r, ph in ((2.5, 5.9, 4.3, -.3, 1), (3.0, 9.1, 6.0, -.2, -1), (.2, 11.4, 6.6, 0, 1), (-1.5, 11.1, 5.3, .1, -1), (-2.8, 10.5, 5.0, .2, 1)):
        bearer((x, y, 0), r, top, 1.5 if y < 7 else 1.9, ph)
    # the lion dancers, the drummer
    lion((.1, -.45, 0), -.86, .96, .95 * det, st, look=(.12, -.06), face_look=(.14, 0), headrot=(0, 0, .34), backyaw=.62)
    point((.95, -.55, 1.0), 5, '#ffdcb0', .2)
    drummer((2.05, -.45, 0), -.5, 1.0, st)
    # people with lanterns
    rnd = lantern(.24, .8, tag='p')
    rnd.location = (0, 0, -50)
    carrier((-1.72, 1.2, 0), .0, .76, 'lotus', 1.62, (.12, -.08), .66, st=st, hs=.46, top='#e58a9c', trim='#fff0d8', sash=None, skirt=('#b3231c', '#e2a93a'), fur_=True, head_=dict(hair='buns', slim=.5))
    carrier((-2.55, 1.7, 0), .12, .8, 'fish', 1.66, (.1, .08), .66, st=st, side=-1, hs=.45, top='#2f669c', trim='#f1c04a', sash=None, fur_=True, puff=1.12, legs='#3a3440', head_=dict(hat=('#b3231c', 'w')))
    carrier((-1.28, 2.9, 0), -.05, .98, rnd, 1.75, (.08, .08), .95, st=st, top='#1f7a6a', trim='#e2a93a', sash=None, skirt=('#f0dcb4', '#b3231c'), pattern='#e2a93a', fur_=True, head_=dict(hair='long', slim=1, lady=True))
    carrier((-2.25, 3.9, 0), .1, 1.04, 'fish', 1.85, (.08, -.06), .85, st=1.3 * st, side=-1, top='#7d2f48', trim='#e2a93a', sash=None, legs='#2d2a33', head_=dict(hair='short'))
    carrier((-3.0, 3.1, 0), .25, 1.0, 'lotus', 1.8, (.08, .05), .75, st=1.3 * st, top='#d98a3a', trim='#fff0d8', sash=None, skirt=('#7a2438', '#e2a93a'), fur_=True, head_=dict(hair='bun', slim=1, lady=True))
    carrier((3.05, 2.5, 0), -.42, .97, rnd, 1.8, (.08, .05), .95, st=1.2 * st, top='#4a6fa5', trim='#f0ddb4', sash=None, skirt=('#e9d3a4', '#4a6fa5'), fur_=True, head_=dict(hair='bun', slim=1, lady=True))
    carrier((1.95, 3.3, 0), -.25, 1.0, 'lotus', 1.95, (.08, -.05), .75, st=1.3 * st, side=-1, top='#3c6e8f', trim='#f1c04a', sash=None, legs='#2d2a33', head_=dict(hair='short'))
    carrier((-1.5, 5.6, 0), .05, 1.0, rnd, 1.9, (.06, .05), .95, st=1.6 * st, top='#b3433a', trim='#f1c04a', sash=None, legs='#2d2a33', head_=dict(hair='short'))


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(3)
    scene(float(os.environ.get('DET', '1')))
    goldworld(.5)
    sun((.45, .75, -.35), 1.2, '#ffd09a', 8)
    area((-2.8, -4.8, 4.6), (.6, .4, 1.6), 2.4, 640, '#ffdfb8')
    area((5.4, -2.6, 3.4), (2.2, 1.6, 2.0), 2.0, 260, '#ff9a5c')
    area((1.5, 6.4, 7.6), (1.6, 2.6, 2.6), 2.4, 420, '#fff0c8')
    camera((-1.0, -6.6, 1.75), (-.55, 4, 2.5), 28, focus=(.3, -.3, 1.8), fstop=4, shift=(-.05, .0))
    setup(w, h, spp, .2)
    if os.environ.get('CROP'):                                                  # a part only: x0,x1,y0,y1 from the top left
        c = [float(v) for v in os.environ['CROP'].split(',')]
        q = bpy.context.scene.render
        q.use_border = q.use_crop_to_border = True
        q.border_min_x, q.border_max_x, q.border_min_y, q.border_max_y = c[0], c[1], 1 - c[3], 1 - c[2]
    print('build', time.time() - t)
    render(out, alpha=True)
    print('all', time.time() - t)
