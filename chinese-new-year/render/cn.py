"""Chinese street kit: lanterns, tiled roofs with raised corners, shop houses, the gate, paving."""
from dragon import *

BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'brush.ttf')     # Ma Shan Zheng, OFL, only the characters used
GOLOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'golos.ttf')
RED, DRED, GOLD = '#a3201c', '#6d1214', '#eab040'


def bars(name, items, m, parent=None, bv=0, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Many boxes as one mesh: items = [(centre, size)] or [(centre, size, turn about y)]."""
    v, f = [], []
    for it in items:
        c, s = it[0], it[1]
        a = it[2] if len(it) > 2 else 0
        ca, sa = math.cos(a), math.sin(a)
        b = len(v)
        for x, y, z in ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)):
            X, Y, Z = x * s[0] / 2, y * s[1] / 2, z * s[2] / 2
            v.append((c[0] + X * ca + Z * sa, c[1] + Y, c[2] - X * sa + Z * ca))
        f += [tuple(b + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    o = add(name, v, f, m, parent=parent, loc=loc, rot=rot)
    if bv:
        bevel(o, bv, 2)
    return o


def glow(name, mid, edge, s):
    """Lit silk: bright and warm in the middle, red towards the edge."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    w = n.new('ShaderNodeLayerWeight')
    w.inputs[0].default_value = .35
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = srgb(mid), srgb(edge)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .0, .62
    L(w.outputs['Facing'], r.inputs['Fac'])
    b.inputs['Base Color'].default_value = srgb(edge)
    b.inputs['Roughness'].default_value = .5
    L(r.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = s
    MATS[name] = m
    return m


def lantern(r=.32, lit=1.0, squash=.82, tag='', sign=None, tassel=True):
    """One lantern as a joined mesh, hanging from (0, 0, 0)."""
    m = glow('silk%s%.2f' % (tag, lit), *(('#ffa02a', '#e03c08') if sign else ('#ff6a10', '#a30d06')), lit) if lit else mat('silk0', '#a01f1b', .5, sheen=.4)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    top = -.28 * r
    H = 2 * r * squash
    prof = []
    for i in range(25):
        a = -pi / 2 + pi * i / 24 * .84 + pi * .08
        prof.append((r * math.cos(a) ** .82, top - H / 2 + H / 2 * math.sin(a) / math.sin(pi / 2 * .84)))
    parts = [lathe('silk', prof, (0, 0, 0), m, 96, wob=lambda a, t: 1 - .045 * abs(math.sin(a * 8)) ** .5 + .0)]
    for z in (top, top - H):
        parts.append(cyl('cap', r * .44, r * .16, (0, 0, z - r * .08), gold, 40, bv=.02 * r))
    parts.append(tube('hook', [(0, 0, 0), (0, 0, top)], .03 * r, gold, res=2))
    for k in range(16):
        a = 2 * pi * k / 16
        parts.append(tube('rib', [(p[0] * .985 * math.cos(a), p[0] * .985 * math.sin(a), p[1]) for p in prof[::4]], .011 * r, gold, res=1))
    if tassel:
        red = mat('tassel', '#c4342a', .6, sheen=.5)
        z = top - H - r * .08
        parts.append(sphere('knot', r * .12, (0, 0, z - r * .1), gold, seg=16))
        parts.append(lathe('tas', [(.05 * r, z - r * .18), (.13 * r, z - r * .3), (.12 * r, z - r * .8), (.17 * r, z - r * 1.35)], (0, 0, 0), red, 40, wob=lambda a, t: 1 + .22 * math.sin(a * 13) * t))
    if sign:
        ink = mat('ink' + tag.strip('L'), '#1d0806', .6)
        t = text('sign', sign, r * 1.02, (0, 0, 0), ink, (0, 0, 0), .004, BRUSH)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        for v in me.vertices:                  # bend the sign round the lantern
            x, y = v.co.x, v.co.y
            an = x / r
            i = next((i for i in range(len(prof) - 1) if prof[i + 1][1] >= top - H / 2 + y), len(prof) - 2)
            (r0, z0), (r1, z1) = prof[i], prof[i + 1]
            q = (r0 + (r1 - r0) * (top - H / 2 + y - z0) / max(1e-6, z1 - z0)) * 1.015 + v.co.z
            v.co = (q * math.sin(an), -q * math.cos(an), top - H / 2 + y)
        me.materials.clear()
        me.materials.append(ink)
        o = bpy.data.objects.new('sign', me)
        bpy.context.collection.objects.link(o)
        bpy.data.objects.remove(t, do_unlink=True)
        parts.append(o)
    bpy.context.view_layer.update()
    return join(parts, 'lantern')


def rope(a, b, sag, n=9):
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, t) + Vector((0, 0, -sag * 4 * t * (1 - t)))) for t in [i / (n - 1) for i in range(n)]]


def string(a, b, sag, src, count, scale=1, light=0, colour='#ff9a4a'):
    """A rope with lanterns."""
    p = rope(a, b, sag, 17)
    tube('rope', p, .012, mat('rope', '#3a221c', .8), res=2)
    for i in range(count):
        t = (i + 1) / (count + 1)
        q = Vector(a).lerp(Vector(b), t) + Vector((0, 0, -sag * 4 * t * (1 - t)))
        inst(src, tuple(q), (0, 0, random.uniform(-1, 1)), scale * random.uniform(.94, 1.05))
        if light:
            point((q[0], q[1], q[2] - .4 * scale), light, colour, .25)


def tiles(name='tiles', c='#3f5a63', c2='#2c3f49'):
    return mat(name, c, .38, coat=.35, var=.6, color2=c2, vscale=2.2, bump=.1, bscale=18)


def roof(w, d, h, up=.45, loc=(0, 0, 0), rot=(0, 0, 0), m=None, pitch=.2, parent=None, over=0.0, hang=True, ridge=True, back=True):
    """A gable roof along x: concave slopes, raised corners, rows of round tiles."""
    E = empty('roof', loc, rot, 1, parent)
    m = m or tiles()
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    n = max(4, int(w / pitch))
    nx = n * 8 + 1

    def z0(x, t):
        a = abs(x) / (w / 2)
        return h * (1 - t) ** 1.55 + up * a ** 5 * t ** 1.2 + .1 * up * a ** 3
    for sd in ((-1, 1) if back else (-1,)):
        def fn(u, v, sd=sd):
            x = (u - .5) * w
            ph = (u * n) % 1
            rib = max(0, 1 - ((ph - .5) / .27) ** 2) ** .5 * pitch * .3
            row = (v * d / 2 / .24) % 1
            sag = .02 * (1 - row)
            ext = 1 + .06 * (abs(x) / (w / 2)) ** 6
            return (x * (1 + .05 * v * (abs(x) / (w / 2)) ** 5), sd * d / 2 * v * ext, z0(x, v) + rib + sag - (.03 if rib == 0 else 0))
        o = grid('tiles', nx, 40, fn, m, parent=E, solid=.05)
        if hang:
            bm = []
            for i in range(n):
                x = (-.5 + (i + .5) / n) * w
                xx = x * (1 + .05 * (abs(x) / (w / 2)) ** 5)
                ext = 1 + .06 * (abs(x) / (w / 2)) ** 6
                bm.append(cyl('end', pitch * .3, .05, (xx, sd * (d / 2 * ext + .01), z0(x, 1) + .0), gold, 14, (pi / 2 * sd, 0, 0), .008))
            for q in bm:
                q.parent = E
        # red board under the eaves
        grid('eave', 40, 2, lambda u, v, sd=sd: ((u - .5) * w * .985, sd * d / 2 * .985, z0((u - .5) * w, 1) - .04 - .16 * v), mat('eave', RED, .45, coat=.3), parent=E, solid=.04)
    # hip lines at the ends and the ridge
    for sx in (-1, 1):
        for sd in ((-1, 1) if back else (-1,)):
            pts = [(sx * w / 2 * (1 + .05 * t) * .99, sd * d / 2 * t * (1 + .06 * t), z0(sx * w / 2, t) + .09) for t in np.linspace(0, 1, 9)]
            e = pts[-1]
            pts += [(e[0] + sx * .1, e[1] + sd * .1, e[2] + .12), (e[0] + sx * .16, e[1] + sd * .14, e[2] + .32)]
            tube('hip', pts, .085, m, E, res=3, radii=[1] * 9 + [.8, .25])
    if ridge:
        pts = [(x, 0, z0(x, 0) + .12 + .25 * up * (abs(x) / (w / 2)) ** 6) for x in np.linspace(-w / 2, w / 2, 21)]
        tube('ridge', pts, .13, m, E, res=4)
        tube('ridge2', [(p[0], p[1], p[2] + .14) for p in pts], .05, gold, E, res=3)
        for sx in (-1, 1):
            q = pts[-1] if sx > 0 else pts[0]
            c = curve([(q[0], 0, q[2]), (q[0] + sx * .12, 0, q[2] + .3), (q[0] - sx * .1, 0, q[2] + .52), (q[0] - sx * .24, 0, q[2] + .38), (q[0] - sx * .12, 0, q[2] + .3)], 12)
            tube('orn', [tuple(p) for p in c], .1, gold, E, radii=list(np.linspace(1.1, .3, 12)))
    return E


def lattice(w, h, kind=0, t=.03, d=.04):
    """Bars of a window w x h, centre at 0."""
    it = [((0, 0, h / 2 - t), (w, d * 1.5, t * 2)), ((0, 0, -h / 2 + t), (w, d * 1.5, t * 2)), ((-w / 2 + t, 0, 0), (t * 2, d * 1.5, h - 4 * t)), ((w / 2 - t, 0, 0), (t * 2, d * 1.5, h - 4 * t))]
    if kind == 0:                       # steps: squares inside squares
        nx, nz = max(2, round(w / .24)), max(2, round(h / .24))
        for i in range(1, nx):
            it.append(((-w / 2 + w * i / nx, 0, 0), (t, d, h)))
        for i in range(1, nz):
            it.append(((0, 0, -h / 2 + h * i / nz), (w, d, t)))
    else:                               # a frame in the middle held by short bars
        a, b = w * .28, h * .3
        for s in (-1, 1):
            it += [((0, 0, s * b), (2 * a, d, t)), ((s * a, 0, 0), (t, d, 2 * b)), ((0, 0, s * b * .5), (a, d, t)), ((s * a * .5, 0, 0), (t, d, b))]
            for q in (-.6, 0, .6):
                it.append(((q * a, 0, s * (b + h / 2) / 2), (t, d, h / 2 - b)))
                it.append(((s * (a + w / 2) / 2, 0, q * b), (w / 2 - a, d, t)))
    return it


def beam(w, z, y, parent, h=.34, d=.2):
    """A painted beam: blue and green fields with gold frames."""
    box('beam', (w, d, h), (0, y, z), mat('beam', RED, .4, coat=.4), .02, parent=parent)
    n = max(1, round(w / 1.1))
    f, g, e = [], [], []
    for i in range(n):
        x = (-.5 + (i + .5) / n) * w
        ww = w / n * .84
        (f if i % 2 == 0 else g).append(((x, y - d / 2 - .012, z), (ww, .03, h * .62)))
        e.append(((x, y - d / 2 - .02, z), (ww * .34, .04, h * .34)))
    bars('fb', f, mat('pblue', '#2b5f8a', .45, coat=.3), parent, .008)
    if g:
        bars('fg', g, mat('pgreen', '#2a7a62', .45, coat=.3), parent, .008)
    bars('fe', e, mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22), parent, .008)


def brackets(w, z, y, parent, step_=.42, s=1.0):
    """Carved brackets under a roof, simplified."""
    r, g = [], []
    n = max(2, round(w / step_))
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        r += [((x, y - .06 * s, z), (.1 * s, .2 * s, .1 * s)), ((x, y - .14 * s, z + .11 * s), (.3 * s, .12 * s, .07 * s))]
        g += [((x + q * .12 * s, y - .14 * s, z + .18 * s), (.08 * s, .14 * s, .07 * s)) for q in (-1, 0, 1)]
    bars('br', r, mat('pgreen', '#2a7a62', .45, coat=.3), parent, .008)
    bars('bg', g, mat('pblue', '#2b5f8a', .45, coat=.3), parent, .008)


def paper(s=1.6, name='paper'):
    return mat(name, '#e9bf78', .8, emit='#ff9e3d', estr=s)


def house(w=5, d=4, f1=2.9, f2=2.4, loc=(0, 0, 0), rot=0, lit=1.5, seed=0, wall='#e9dcc4', tile=None, up=.45, floors=2, parent=None):
    """A shop house, its front at y = 0 looking to -y."""
    rg = random.Random(seed)
    E = empty('house', loc, (0, 0, rot), 1, parent)
    red = mat('col', RED, .32, coat=.5)
    wood_ = mat('latt', '#7c231c', .45, coat=.3)
    dark = mat('plinth', '#8d857d', .8, bump=.3, bscale=9, var=.4)
    H = f1 + (f2 if floors > 1 else 0)
    box('walls', (w, d, H), (0, d / 2 + .25, H / 2), mat('wall%s' % wall, wall, .85, bump=.12, bscale=14), .02, parent=E)
    box('step', (w + .5, 1.0, .22), (0, .0, .11), dark, .03, parent=E)
    n = max(2, round(w / 1.7))
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        cyl('col', .13, H, (x, -.02, 0), red, 28, parent=E)
        cyl('base', .2, .16, (x, -.02, .2), dark, 28, bv=.03, parent=E)
    pp = paper(lit, 'paper%.2f' % lit)
    for fl, (z0, h) in enumerate(((.22, f1 - .22), (f1, f2))[:floors]):
        its = []
        for i in range(n):
            x = -w / 2 + w * (i + .5) / n
            ww = w / n - .3
            hh = h - .75
            zc = z0 + hh / 2 + (.02 if fl == 0 else .3)
            if fl == 1:
                hh = h - 1.0
                zc = z0 + hh / 2 + .5
            box('light', (ww, .04, hh), (x, .2, zc), pp, 0, parent=E)
            m2 = 2
            for k in range(m2):
                xx = x + (k - (m2 - 1) / 2) * ww / m2
                if fl == 0:
                    its += [((xx + c[0], .14 + c[1], zc + hh * .16 + c[2]), s) for c, s in lattice(ww / m2 - .02, hh * .66, 0)]
                    its.append(((xx, .14, zc - hh / 2 + hh * .085), (ww / m2 - .02, .07, hh * .17)))
                else:
                    its += [((xx + c[0], .14 + c[1], zc + c[2]), s) for c, s in lattice(ww / m2 - .02, hh, 1)]
        bars('lattice', its, wood_, E)
        beam(w + .1, z0 + h - .3, .0, E)
        if fl == 1:                      # a balcony rail
            r = [((0, -.42, z0 + .62), (w + .2, .07, .07)), ((0, -.42, z0 + .2), (w + .2, .06, .06))]
            q = round(w / .22)
            r += [((-w / 2 + w * i / q, -.42, z0 + .41), (.035, .035, .4)) for i in range(q + 1)]
            bars('rail', r, wood_, E)
            box('floor', (w + .3, .8, .1), (0, -.1, z0 + .1), wood_, .01, parent=E)
    for sx in (-1, 1):
        side_wall(d - .1, H, d / 2 + .25, sx * w / 2, E, sx)
    if floors > 1:
        # a narrow roof over the ground floor
        roof(w + .7, 2.0, .5, up * .55, (0, .1, f1 - .16), (0, 0, 0), tile, .2, E, back=False, ridge=False)
    brackets(w, H - .02, .0, E)
    roof(w + 1.3, d + 1.7, 1.25, up, (0, d / 2 + .1, H + .2), (0, 0, 0), tile, .2, E)
    return E


def gate(loc=(0, 0, 0), rot=0, words='恭喜发财', scale=1, w=5.2, side=2.4, h=5.2, parent=None):
    """The big gate over the street with the New Year greeting."""
    E = empty('gate', loc, (0, 0, rot), scale, parent)
    red = mat('col', RED, .32, coat=.5)
    stone = mat('stone', '#cfc6b8', .75, bump=.25, bscale=12, var=.3)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    X = (-w / 2 - side, -w / 2, w / 2, w / 2 + side)
    for i, x in enumerate(X):
        hh = h + (1.2 if i in (1, 2) else -.4)
        cyl('col', .24, hh, (x, 0, 0), red, 40, parent=E)
        lathe('base', [(.52, 0), (.52, .3), (.42, .42), (.5, .58), (.44, .82), (.3, .95), (.27, 1.05)], (x, 0, 0), stone, 40, parent=E)
        for q in (.0, .28):
            cyl('ring', .255, .06, (x, 0, hh - .95 - q), gold, 40, parent=E)

    def bay(x, ww, z, hh, wrd=None):
        B = empty('bay', (x, 0, 0), (0, 0, 0), 1, E)
        beam(ww, z, 0, B, .42, .34)
        beam(ww, z + hh, 0, B, .42, .34)
        box('board', (ww - .3, .12, hh - .42), (0, 0, z + hh / 2), mat('board', '#1f4f6b', .4, coat=.4), .02, parent=B)
        if wrd:
            bw = ww * .72
            box('bf', (bw + .24, .2, hh - .5), (0, -.05, z + hh / 2), gold, .05, parent=B)
            box('bb', (bw, .22, hh - .72), (0, -.07, z + hh / 2), mat('boardr', '#8f1716', .3, coat=.6), .04, parent=B)
            for i, ch in enumerate(wrd):
                text('w', ch, hh * .62, ((i - (len(wrd) - 1) / 2) * bw / len(wrd) * .98, -.2, z + hh / 2), mat('goldt', '#ffd06a', .3, .5, emit='#ffc65a', estr=.35), depth=.03, font=BRUSH, parent=B)
        else:
            bars('orn', [((q * ww * .26, -.08, z + hh / 2), (ww * .2, .06, hh * .34)) for q in (-1, 0, 1)], gold, B, .02)
        brackets(ww + .3, z + hh + .28, 0, B, .4, 1.15)
        brackets(ww + .3, z + hh + .28, .3, B, .4, 1.15)
        roof(ww + 1.5, 2.3, .85, .6, (0, 0, z + hh + .52), (0, 0, 0), None, .19, B)
    bay(0, w - .1, h - .7, 1.75, words)
    bay(-w / 2 - side / 2, side - .1, h - 1.75, .8)
    bay(w / 2 + side / 2, side - .1, h - 1.75, .8)
    return E


def paving(loc=(0, 0, 0), size=40, c='#8f8379', c2='#6c6360', wet=.32, name='paving', sc=1.35):
    if name not in MATS:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        n, L = m.node_tree.nodes, m.node_tree.links.new
        b = n.get('Principled BSDF')
        tc = n.new('ShaderNodeTexCoord')
        br = n.new('ShaderNodeTexBrick')
        br.inputs['Scale'].default_value = sc
        br.inputs['Mortar Size'].default_value = .012
        br.inputs['Mortar Smooth'].default_value = .5
        br.inputs['Color1'].default_value, br.inputs['Color2'].default_value = srgb(c), srgb(c2)
        br.inputs['Mortar'].default_value = srgb('#4a4246')
        L(tc.outputs['Object'], br.inputs['Vector'])
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = 5
        t.inputs['Detail'].default_value = 8
        L(tc.outputs['Object'], t.inputs['Vector'])
        mx = n.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'MULTIPLY'
        mx.inputs[0].default_value = .5
        L(br.outputs['Color'], mx.inputs[6])
        L(t.outputs['Color'], mx.inputs[7])
        L(mx.outputs[2], b.inputs['Base Color'])
        r = n.new('ShaderNodeMapRange')
        r.inputs[1].default_value, r.inputs[2].default_value = .4, .62
        r.inputs[3].default_value, r.inputs[4].default_value = wet, .7
        t3 = n.new('ShaderNodeTexNoise')
        t3.inputs['Scale'].default_value = .7
        L(tc.outputs['Object'], t3.inputs['Vector'])
        L(t3.outputs['Fac'], r.inputs[0])
        L(r.outputs[0], b.inputs['Roughness'])
        ad = n.new('ShaderNodeMath')
        ad.operation = 'MULTIPLY_ADD'
        ad.inputs[1].default_value = -1.2
        L(br.outputs['Fac'], ad.inputs[0])
        L(t.outputs['Fac'], ad.inputs[2])
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = .5
        bp.inputs['Distance'].default_value = .025
        L(ad.outputs[0], bp.inputs['Height'])
        L(bp.outputs['Normal'], b.inputs['Normal'])
        MATS[name] = m
    s = size / 2
    return add('ground', [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], MATS[name], loc=loc)


def side_wall(w, h, y, x, parent, sd):
    """Timber frame on the end wall of a house."""
    m = mat('latt', '#7c231c', .45, coat=.3)
    it = [((x, y, h * t), (.08, w, .14)) for t in (.03, .48, .97)] + [((x, y + w * q, h / 2), (.08, .14, h)) for q in (-.5, -.17, .17, .5)]
    bars('frame', it, m, parent, .01)


def mountains(y=70, seed=2, layers=(('#a77f98', 13, 0), ('#8d7596', 9, 10), ('#6f6a8c', 6, 22))):
    """Soft far hills, paler with distance."""
    rg = np.random.default_rng(seed)
    for i, (c, h, dy) in enumerate(layers):
        ph = rg.uniform(0, 9, 5)

        def fn(u, v, ph=ph, h=h, yy=y - dy):
            x = (u - .5) * 190
            z = h * (.45 + .3 * math.sin(x * .05 + ph[0]) + .17 * math.sin(x * .13 + ph[1]) + .07 * math.sin(x * .31 + ph[2]) + .03 * math.sin(x * .8 + ph[3]))
            return (x, yy - (1 - v) * 4, z * v)
        m = mat('hill%s' % c, c, 1, emit=c, estr=.7)
        grid('hill', 160, 8, fn, m)


def goldworld(light=.6):
    """Light of a golden evening. The sky itself is transparent here: grade.py paints it yellow-gold, as on the textbook page."""
    return world([(-1, '#b08a6a'), (-.02, '#ffe6b0'), (.3, '#ffdf9e'), (1, '#e8c79a')], light)


def cloud(loc, s=1.0, flip=1, seed=0):
    """A cloud as in old Chinese paintings: rounded steps with spirals."""
    E = empty('cloud', loc, (0, 0, 0), (s * flip, s, s))
    body_ = mat('cloudm', '#fff0c4', .7, emit='#fff0c0', estr=.9)
    line = mat('cloudl', '#e09a2c', .5, emit='#e39a28', estr=.6)
    for i, (x, z, r) in enumerate(((0, 0, 1.0), (1.15, -.18, .72), (-1.15, -.2, .8), (.55, .72, .62), (-.55, .62, .55), (2.0, -.38, .46), (-2.1, -.42, .5))):
        y = .12 * (i % 3)
        lathe('d', [(0, .1), (r * .8, .1), (r * .97, .05), (r, -.04)], (x, y, z), body_, 56, (pi / 2, 0, 0), parent=E, cap=False)
        tube('rim', [(x + r * .985 * math.cos(a), y - .06, z + r * .985 * math.sin(a)) for a in np.linspace(0, 2 * pi, 25)[:-1]], .035, line, E, cyclic=True, res=2)
        tube('sp', [(x + r * (.76 - .1 * a) * math.cos(a + i), y - .11, z + r * (.76 - .1 * a) * math.sin(a + i)) for a in np.linspace(0, 6.6, 26)], .035, line, E, res=2, radii=list(np.linspace(1, .5, 26)))
    tube('tail', [(-2.4, 0, -.75), (-.8, 0, -.82), (.8, 0, -.8), (2.6, 0, -.8), (3.8, 0, -.62)], .17, body_, E, radii=[.4, 1.4, 1.5, 1.1, .15])
    return E


def scraps(n=700, x=4.2, y0=-6, y1=16, seed=3):
    """Red paper left from the firecrackers."""
    rg = np.random.default_rng(seed)
    for nm, col, k in (('scr', '#b8261f', .8), ('scg', '#e3aa3c', .2)):
        v, f = [], []
        for i in range(int(n * k)):
            c = np.array([rg.uniform(-x, x), rg.uniform(y0, y1), .012])
            a = rg.uniform(0, 2 * pi)
            u = np.array([math.cos(a), math.sin(a), rg.uniform(-.15, .3)]) * rg.uniform(.02, .045)
            w = np.array([-math.sin(a), math.cos(a), rg.uniform(-.1, .3)]) * rg.uniform(.015, .03)
            b = len(v)
            v += [tuple(c - u - w), tuple(c + u - w), tuple(c + u + w + [0, 0, .012]), tuple(c - u + w)]
            f.append((b, b + 1, b + 2, b + 3))
        add(nm, v, f, mat(nm, col, .6))


def drum(loc, r=.6, h=.75, rot=0, parent=None, sticks=True):
    """A big red drum on a stand, with sticks."""
    E = empty('drum', loc, (0, 0, rot), 1, parent)
    red = mat('col', RED, .32, coat=.5)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    z = .5
    lathe('shell', [(r * .93, z), (r * 1.06, z + h * .25), (r * 1.1, z + h * .5), (r * 1.06, z + h * .75), (r * .93, z + h)], (0, 0, 0), red, 64, parent=E, cap=False)
    skin = mat('skin_d', '#ead9b6', .6, bump=.1, bscale=30)
    lathe('skin', [(0, z + h + .03), (r * .8, z + h + .028), (r * .95, z + h)], (0, 0, 0), skin, 64, parent=E, cap=False)
    for zz in (z + .05, z + h - .05):
        for i in range(36):
            a = 2 * pi * i / 36
            sphere('nail', .026, (r * .985 * math.cos(a), r * .985 * math.sin(a), zz), gold, parent=E, seg=10)
    for i in range(4):
        a = pi / 4 + pi / 2 * i
        lathe('handle', [(.1, 0), (.12, .02), (.1, .04)], (r * 1.1 * math.cos(a), r * 1.1 * math.sin(a), z + h * .5), gold, 20, (0, pi / 2, a), parent=E)
        tube('leg', [(r * 1.0 * math.cos(a), r * 1.0 * math.sin(a), z + .15), (r * .9 * math.cos(a), r * .9 * math.sin(a), z - .1), (r * 1.12 * math.cos(a), r * 1.12 * math.sin(a), .04)], .055, mat('latt', '#7c231c', .45, coat=.3), E)
    for s in (-1, 1) if sticks else ():
        S = empty('st', (s * .16, -.1, z + h + .08), (0, 0, s * .45 + .2), 1, E)
        tube('stick', [(0, -.34, .02), (0, .3, .0)], .024, wood('stick', '#d9a662', '#b97f3c', axis='y'), S)
        sphere('knob', .05, (0, .32, 0), mat('tassel', '#c4342a', .6, sheen=.5), parent=S)
    return E
