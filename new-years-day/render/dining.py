"""The dining room: a roast beef lunch for the whole family."""
from lib import *

TH = .76   # table height


def beefmat():
    """Cut face of roast beef: rosy inside, brown at the edge."""
    m = bpy.data.materials.new('cut')
    m.use_nodes = True
    n, L = m.node_tree.nodes, m.node_tree.links.new
    b = n.get('Principled BSDF')
    tc = n.new('ShaderNodeTexCoord')
    ln = n.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    sc = n.new('ShaderNodeMapping')
    sc.inputs['Scale'].default_value = (1 / .135, 1 / .105, 0)
    L(tc.outputs['Object'], sc.inputs['Vector'])
    ns = n.new('ShaderNodeTexNoise')
    ns.inputs['Scale'].default_value = 26
    ns.inputs['Detail'].default_value = 6
    L(tc.outputs['Object'], ns.inputs['Vector'])
    ad = n.new('ShaderNodeMath')
    ad.operation = 'MULTIPLY_ADD'
    ad.inputs[1].default_value = .35
    L(sc.outputs['Vector'], ln.inputs[0])
    L(ns.outputs['Fac'], ad.inputs[0])
    L(ln.outputs['Value'], ad.inputs[2])
    r = n.new('ShaderNodeValToRGB')
    el = r.color_ramp.elements
    el[0].position, el[0].color = .2, srgb('#c9606a')
    el[1].position, el[1].color = 1.13, srgb('#5a2f20')
    for p, c in ((.62, '#cf7470'), (.86, '#c08a72'), (1.0, '#9a6248')):
        e = el.new(min(p, 1))
        e.color = srgb(c)
    mr = n.new('ShaderNodeMapRange')
    mr.inputs[2].default_value = 1.18
    L(ad.outputs[0], mr.inputs[0])
    L(mr.outputs[0], r.inputs['Fac'])
    L(r.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .38
    b.inputs['Coat Weight'].default_value = .25
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .35
    bp.inputs['Distance'].default_value = .008
    L(ns.outputs['Fac'], bp.inputs['Height'])
    L(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def slab(name, r, th, m_side, m_cut, loc, rot, seed, parent=None, n=72):
    """A slice or joint of meat, axis = local Z."""
    rnd = random.Random(seed)
    ph = [rnd.random() * 6 for _ in range(4)]

    def rad(a):
        return 1 + .05 * math.sin(2 * a + ph[0]) + .035 * math.sin(3 * a + ph[1]) + .02 * math.sin(7 * a + ph[2])
    v, f = [], []
    prof = [(0, .0), (.94, 0), (1, .08), (1, .92), (.94, 1), (0, 1)] if th < .04 else [(0, 0), (.95, 0), (1, .03)] + [(1 + .02 * math.sin(i * 1.9), .03 + .8 * i / 12) for i in range(1, 13)] + [(.93, .9), (.75, .965), (.4, 1), (0, 1.005)]
    for (q, z) in prof:
        for k in range(n):
            a = 2 * pi * k / n
            rr = max(q, .002) * rad(a)
            v.append((r * 1.27 * rr * math.cos(a), r * rr * math.sin(a), z * th))
    for i in range(len(prof) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            f.append((i * n + k, i * n + k2, (i + 1) * n + k2, (i + 1) * n + k))
    o = add(name, v, f, m_side, smooth=True, loc=loc, rot=rot, parent=parent)
    o.data.materials.append(m_cut)
    for p in o.data.polygons:
        c = p.center
        if p.index < n or (th < .04 and p.index >= n * (len(prof) - 2)):
            p.material_index = 1
    o.modifiers.new('es', 'EDGE_SPLIT').split_angle = 1.0
    return o


def roast(x, y, z, rot):
    e = empty('roast', (x, y, z), (0, 0, rot))
    ch = mat('china', '#fbf7f0', .18, coat=.6)
    gold = mat('gold', '#d9a441', .22, metal=1)
    lathe('plat', [(.2, 0), (.24, .004), (.33, .026), (.36, .034), (.362, .04), (.33, .034), (.24, .013), (.001, .011)], (0, 0, 0), ch, 80, scale=(1.32, .92, 1), parent=e)
    lathe('platg', [(.352, .0375), (.359, .0405), (.362, .0405), (.3625, .038)], (0, 0, 0.0006), gold, 80, scale=(1.32, .92, 1), parent=e, cap=False)
    crust = mat('crust', '#7a3f22', .4, var=.9, vscale=14, color2='#3d1c10', bump=.9, bscale=34, coat=.35, detail=9)
    cut = beefmat()
    # joint lying along X; its cut face looks to -X and a little to the viewer
    j = empty('jt', (.33, .03, .125), (0, -pi / 2, 0), 1, e)
    j.rotation_euler = Euler((0, -pi / 2, 0))
    slab('joint', .108, .46, crust, cut, (0, 0, .0), (0, 0, pi / 2), 3, parent=j)
    j.rotation_euler = Euler((0, pi / 2, 0))
    j.location = (-.12, .03, .118)
    rr_ = random.Random(3)          # the same outline as the joint
    ph = [rr_.random() * 6 for _ in range(4)]
    tw = mat('twine', '#e9dcc0', .9, bump=.5, bscale=200)
    for i in range(5):
        xx = -.06 + i * .085
        pts = []
        for k in range(30):
            a = 2 * pi * k / 30
            R = 1.035 * (1 + .05 * math.sin(2 * a + ph[0]) + .035 * math.sin(3 * a + ph[1]) + .02 * math.sin(7 * a + ph[2]))
            pts.append((xx + .003 * math.sin(a * 2), .03 + .137 * R * math.cos(a), .118 + .108 * R * math.sin(a)))
        # matches the oval of the joint (tall in Z)
        tube('tw', pts, .0032, tw, parent=e, cyclic=True, res=3)
    # slices leaning in front of the cut
    for i in range(4):
        slab('sl%d' % i, .094, .015, crust, cut, (-.17 - i * .052, .02 - .016 * i, .092 - i * .02), (.06 * (i - 1), -.62 + i * .13, .3 + .1 * i), 10 + i, parent=e)
    # potatoes, carrots, sprouts, rosemary around
    rnd = random.Random(6)
    pot = mat('potato', '#dfb262', .5, var=.85, vscale=20, color2='#a86a2c', bump=.6, bscale=40, coat=.35)
    car = mat('carrot', '#e0762f', .35, var=.3, vscale=20, color2='#b9521d', bump=.25, bscale=50, coat=.4)
    spr = mat('sprout', '#7c9550', .55, var=.8, vscale=26, color2='#4a6b34', bump=.6, bscale=40, coat=.25)
    ros = mat('rosem', '#4f6f4c', .7)
    for i in range(42):
        a = 2 * pi * i / 42 + rnd.uniform(-.06, .06)
        rr = rnd.uniform(.86, 1.0)
        px, py = .4 * rr * math.cos(a), .255 * rr * math.sin(a)
        if py > .1 and abs(px) < .3 and i % 2:
            continue
        if px < -.2 and abs(py) < .13:
            continue
        k = i % 5
        if k == 0:
            o = sphere('pt', .046, (px, py, .058), pot, (1.25, .95, .85), (rnd.random(), rnd.random(), rnd.random() * 3), 28, parent=e)
            displace(o, .035, .045)
        elif k in (1, 3):
            lathe('ca', [(.001, 0), (.012, .01), (.02, .06), (.024, .12), (.018, .13), (.001, .132)], (px * .97 + .065 * math.sin(a), py * .97 - .065 * math.cos(a), .047), car, 24, (pi / 2 + rnd.uniform(-.05, .05), 0, a + pi + rnd.uniform(-.25, .25)), parent=e)
        else:
            for q in range(2):
                c = (px + rnd.uniform(-.02, .02), py + rnd.uniform(-.02, .02), .045 + q * .02)
                o = sphere('sp', .027, c, spr, seg=24, parent=e)
                for w in range(4):
                    aa = w * pi / 2 + rnd.random()
                    sphere('spl', .0268, (c[0] + .003 * math.cos(aa), c[1] + .003 * math.sin(aa), c[2] - .002), spr, (1.02, 1.05, .9), (.5, 0, aa), 20, parent=e)
    for (sx, sy, rz) in ((-.33, -.2, .5), (.3, -.21, 2.6), (.42, .05, 1.4), (-.05, -.24, .1)):
        pts = [Vector((sx, sy, .075)) + Vector((math.cos(rz) * t, math.sin(rz) * t, .03 * math.sin(t * 16))) for t in (0, .05, .1, .16)]
        tube('rs', [tuple(p) for p in pts], .0022, ros, parent=e, res=2)
        for t in range(34):
            q = t / 34 * .16
            a = rnd.random() * 6
            p = Vector((sx, sy, .075)) + Vector((math.cos(rz) * q, math.sin(rz) * q, .03 * math.sin(q * 16)))
            sphere('rl', .013, tuple(p + Vector((math.cos(a) * .009, math.sin(a) * .009, .006))), ros, (1, .13, .13), (0, rnd.uniform(-1, 1), a), 8, parent=e)


def plate(x, y, rot, seed=0):
    e = empty('pl', (x, y, TH + .004), (0, 0, rot))
    ch = mat('china', '#fbf7f0', .18, coat=.6)
    col = mat('rim', '#4f8178', .2, coat=.6)
    gold = mat('gold', '#d9a441', .22, metal=1)
    lathe('ch', [(.1, 0), (.12, .003), (.15, .013), (.152, .016), (.12, .007), (.001, .006)], (0, 0, 0), col, 72, parent=e)
    lathe('pp', [(.075, .012), (.085, .013), (.128, .029), (.13, .032), (.127, .0325), (.088, .019), (.001, .0175)], (0, 0, 0), ch, 72, parent=e)
    lathe('pg', [(.116, .0288), (.1175, .0302), (.12, .0306), (.1205, .0296)], (0, 0, .0009), gold, 72, parent=e, cap=False)
    sil = mat('silver', '#dcdce2', .16, metal=1)
    # knife, fork, spoon
    box('kb', (.018, .115, .003), (.185, .045, .006), sil, .0015, parent=e)
    lathe('kh', [(.001, 0), (.007, .004), (.008, .05), (.006, .09), (.001, .094)], (.185, -.012, .008), sil, 20, (pi / 2, 0, 0), (1.1, .6, 1), parent=e)
    lathe('fh', [(.001, 0), (.007, .004), (.005, .06), (.004, .11), (.001, .112)], (-.185, .01, .008), sil, 20, (pi / 2, 0, 0), (1.1, .6, 1), parent=e)
    box('fb', (.024, .03, .003), (-.185, .024, .008), sil, .0015, parent=e)
    for k in range(4):
        box('ft', (.003, .05, .0028), (-.194 + k * .006, .06, .009), sil, .001, parent=e)
    # napkin on the plate, tied with a ribbon
    nap = mat('nap%d' % (seed % 2), ['#a8474f', '#d8a94e'][seed % 2], .9, sheen=.3, bump=.4, bscale=300)
    def nf(u, v):
        w = .034 + .05 * abs(v - .5) ** 1.1 * 2
        yy = (v - .5) * .2
        return ((u - .5) * 2 * w, yy, .034 + .008 * math.cos((u - .5) * 2 * w * 260) + .012 * (1 - (2 * u - 1) ** 2))
    grid('np', 48, 30, nf, nap, parent=e, solid=.003)
    lathe('nr', [(.018, -.012), (.021, -.011), (.021, .011), (.018, .012)], (0, 0, .041), gold, 40, (pi / 2, 0, 0), (1.9, .8, 1), parent=e, cap=False)
    return e


def glass(x, y, h=.17, drink='#c23a48', lvl=.55):
    g = mat('gls', '#ffffff', .0, trans=1, ior=1.45)
    r = .036
    p = [(.03, 0), (.031, .003), (.006, .008), (.0045, .02), (.0045, .065), (.012, .075), (r * .95, .1), (r * 1.08, .13), (r, h), (r - .0015, h), (r * 1.08 - .002, .13), (r * .95 - .002, .101), (.01, .078), (.001, .076)]
    o = lathe('gl', p, (x, y, TH + .003), g, 48)
    o.visible_shadow = False
    if drink:
        d = mat('dr' + drink, drink, .05, trans=.55, ior=1.33)
        zt = .08 + (h - .08) * lvl
        lathe('dr', [(.001, .0775), (.0095, .0785), (r * .95 - .003, .1015), (r * 1.08 - .0032, .129), (r * 1.06 - .003, zt), (.001, zt)], (x, y, TH + .003), d, 48).visible_shadow = False


def candle(x, y, h, z=TH):
    br = mat('gold', '#d9a441', .22, metal=1)
    lathe('cs', [(.045, 0), (.047, .006), (.02, .014), (.009, .03), (.008, .1), (.014, .115), (.02, .125), (.024, .14), (.014, .142), (.001, .142)], (x, y, z), br, 40)
    lathe('cn', [(.0105, 0), (.0105, h - .004), (.008, h), (.001, h - .002)], (x, y, z + .13), mat('wax', '#fff3df', .5, sss=.5, emit='#ffcf90', estr=.12), 28)
    lathe('fl', [(.001, 0), (.006, .008), (.0072, .016), (.004, .032), (.0005, .046)], (x, y, z + .137 + h), mat('flame', '#ffd27a', .5, emit='#ffb040', estr=22), 20)
    point((x, y, z + .165 + h), 1.6, '#ff9a3c', .015)


def chair(x, y, rot, col):
    e = empty('ch', (x, y, 0), (0, 0, rot))
    wd = wood('chw', '#6b4029', '#99633f', .38, 1.3, 'z', .35)
    for sx in (-.2, .2):
        tube('leg', [(sx, -.2, 0), (sx, -.19, .45)], .019, wd, parent=e)
        tube('post', [(sx, .2, 0), (sx, .19, .45), (sx * .97, .225, .78), (sx * .93, .27, 1.08)], .02, wd, parent=e)
        sphere('fin', .026, (sx * .93, .272, 1.1), wd, (1, 1, 1.2), seg=20, parent=e)
    box('seat', (.46, .44, .035), (0, 0, .455), wd, .015, parent=e)
    q = box('cush', (.41, .39, .05), (0, 0, .49), mat('cu' + col, col, .92, sheen=.4, bump=.4, bscale=130), .02, parent=e)
    subsurf(q, 2)
    for i, z in enumerate((.66, .82, .98)):
        def sl(u, v, z=z):
            xx = (u - .5) * .37
            return (xx, .222 + (z - .66) * .13 + .03 * (1 - (2 * u - 1) ** 2), z + (v - .5) * (.075 + .025 * (1 - (2 * u - 1) ** 2)))
        grid('sl', 20, 6, sl, wd, parent=e, solid=.016)
    return e


def fire(x, y, z, s=1):
    rnd = random.Random(4)
    m1 = mat('fl1', '#000000', 1, spec=0, emit='#ff5206', estr=1.5)
    m2 = mat('fl2', '#000000', 1, spec=0, emit='#ff8a10', estr=1.9)
    m3 = mat('fl3', '#000000', 1, spec=0, emit='#ffc23c', estr=2.4)
    for mm, n, h, w, yy in ((m1, 7, .46, .075, .05), (m2, 6, .33, .055, 0), (m3, 5, .2, .035, -.05)):
        for i in range(n):
            xx = (i - (n - 1) / 2) * .085 * (1.1 if mm == m1 else .95)
            hh = h * (1 - abs(xx) * 1.3) * rnd.uniform(.75, 1.15)
            prof = []
            for k in range(13):
                t = k / 12
                prof.append((max(.0008, w * (math.sin(pi * t ** .62)) ** 1.1 * (1 - .15 * t)), hh * t))
            ph = rnd.random() * 6
            v, f = [], []
            for k, (r, zz) in enumerate(prof):
                bx = .035 * math.sin(k * .55 + ph) * (k / 12)
                for a in range(20):
                    v.append((bx + r * math.cos(a * pi / 10), r * .5 * math.sin(a * pi / 10), zz))
            for k in range(12):
                for a in range(20):
                    f.append((k * 20 + a, k * 20 + (a + 1) % 20, (k + 1) * 20 + (a + 1) % 20, (k + 1) * 20 + a))
            add('fl', v, f, mm, smooth=True, loc=(x + xx * s, y + yy, z + .04), scale=(s, s, s))
    lg = wood('log', '#4a2e22', '#7a4c33', .8, 1, 'x', 0, .6)
    for (lx, ly, lz, rz, ry) in ((-.02, .02, .05, .12, 0), (.04, -.08, .05, -.15, 0), (0, -.02, .13, .35, .1)):
        lathe('lg', [(.04, -.3), (.048, -.28), (.05, 0), (.047, .28), (.04, .3)], (x + lx, y + ly, z + lz), lg, 24, (0, pi / 2 + ry, rz))
    point((x, y - .16, z + .26), 46 * s, '#ff7f2a', .12)


def fireplace(x, y):
    st = mat('fbrick', '#a5614f', .85, var=.7, vscale=5, color2='#7a4238', bump=.3, bscale=30)
    mo = mat('mort', '#d8c4b0', .95)
    tr = mat('trim', '#fbf3e8', .42, coat=.12)
    bl = mat('soot', '#2b2024', .95, bump=.4, bscale=20)
    for s in (-1, 1):
        box('fbk', (.55, .2, 1.35), (x + s * .725, y + .1, .675), mo, 0)
    box('fbk', (.92, .2, .5), (x, y + .1, 1.11), mo, 0)
    # bricks round the opening
    rnd = random.Random(9)
    for r in range(17):
        for c in range(-1, 9):
            bw, bh = .235, .075
            bx = x - .95 + c * bw + (bw / 2 if r % 2 else 0) + .06
            bz = .045 + r * .08
            if abs(bx - x) < .52 and bz < .84:
                continue
            if abs(bx - x) > .92:
                continue
            box('bk', (bw - .012, .05, bh - .008), (bx, y - .012 + rnd.uniform(-.004, .004), bz), st, .006, seg=2)
    # opening
    v = [(x - .45, y - .03, .03), (x + .45, y - .03, .03), (x + .3, y + .42, .03), (x - .3, y + .42, .03), (x - .45, y - .03, .86), (x + .45, y - .03, .86), (x + .3, y + .42, .86), (x - .3, y + .42, .86)]
    add('hole', v, [(0, 1, 2, 3), (2, 6, 7, 3), (1, 5, 6, 2), (3, 7, 4, 0), (4, 7, 6, 5)], bl)
    # the dark hole must be seen through the brick backing: a black frame plane is enough
    box('hearth', (2.2, .5, .06), (x, y - .22, .03), mat('slate', '#6f6a75', .6, bump=.2, bscale=20), .012)
    for s in (-1, 1):
        box('pil', (.2, .16, 1.3), (x + s * 1.03, y - .04, .65), tr, .015)
        box('pil2', (.12, .02, 1.0), (x + s * 1.03, y - .13, .66), tr, .01)
    box('man0', (2.32, .2, .14), (x, y - .06, 1.36), tr, .015)
    box('man1', (2.46, .3, .05), (x, y - .1, 1.45), tr, .015)


def swag(x0, x1, y, z, n=420, sag=.09, loops=3, seed=5):
    fir = mat('fir', '#3f7a5f', .8, var=.5, vscale=9, color2='#2c5a4a')
    rnd = random.Random(seed)
    for i in range(n):
        u = rnd.random()
        zz = z - sag * abs(math.sin(u * pi * loops)) + rnd.uniform(-.025, .025)
        sphere('n', .042, (x0 + u * (x1 - x0), y + rnd.uniform(-.025, .025), zz), fir, (.16, .16, 1), (rnd.uniform(-1.2, 1.2), rnd.uniform(-1.6, 1.6), 0), 6)
    k = int((x1 - x0) / .1)
    for i in range(k):
        u = (i + .5) / k
        zz = z - sag * abs(math.sin(u * pi * loops))
        sphere('gl', .013, (x0 + u * (x1 - x0), y - .04, zz), mat('fl', '#ffcf86', .3, emit='#ffb45a', estr=14), seg=12)
        if i % 3 == 0:
            sphere('be', .02, (x0 + (u + .4 / k) * (x1 - x0), y - .04, zz - .02), mat('berry', '#b8303c', .25, coat=.6), seg=14)


def winter_window(x, y, z, w, h, cur='#5f9189'):
    tr = mat('trim', '#fbf3e8', .42, coat=.12)
    sky = bpy.data.materials.new('skyp')
    sky.use_nodes = True
    n, L = sky.node_tree.nodes, sky.node_tree.links.new
    b = n.get('Principled BSDF')
    tc = n.new('ShaderNodeTexCoord')
    sp = n.new('ShaderNodeSeparateXYZ')
    L(tc.outputs['Generated'], sp.inputs[0])
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = srgb('#ffd3ae'), srgb('#93a7dc')
    L(sp.outputs['Z'], r.inputs[0])
    L(r.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1.1
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    box('sky', (w * 2.4, .02, h * 1.6), (x, y + 1.2, z + h * .55), sky, 0)
    sn = mat('snowo', '#eef0fb', .9, emit='#dfe4fa', estr=.55)
    o = sphere('hill', 1.3, (x - .5, y + .9, z - 1.0), sn, (1.6, .4, .95))
    sphere('hill', 1.2, (x + 1.0, y + .7, z - 1.0), sn, (1.3, .4, .85))
    for tx, s in ((-.35 * w, .9), (.05 * w, .6), (.36 * w, 1.0)):
        for t in range(4):
            lathe('wt', [(.26 * s * (1 - t * .2), 0), (.01, .34 * s)], (x + tx, y + .55, z + .02 + t * .19 * s), mat('wfir', '#5c9480', .9, emit='#5c9480', estr=.25), 14)
            lathe('ws', [(.17 * s * (1 - t * .2), .13 * s), (.01, .36 * s)], (x + tx, y + .54, z + .035 + t * .19 * s), sn, 14)
    for sx in (-1, 1):
        box('wf', (.09, .12, h + .1), (x + sx * (w / 2 + .03), y, z + h / 2), tr, .012)
    box('wt', (w + .3, .14, .12), (x, y, z + h + .05), tr, .015)
    box('ws', (w + .34, .22, .05), (x, y - .04, z - .03), tr, .015)
    box('wm', (.045, .05, h), (x, y, z + h / 2), tr, .008)
    for q in (.33, .66):
        box('wm', (w, .042, .035), (x, y, z + h * q), tr, .008)
    cm = mat('cu' + cur, cur, .9, sheen=.4, bump=.2, bscale=200)
    for sx in (-1, 1):
        def cf(u, v, sx=sx):
            pinch = 1 - .5 * math.exp(-((v - .36) / .2) ** 2)
            return (x + sx * (w / 2 + .16 - u * w * .36 * pinch), y - .22 + .028 * math.sin(u * 30) * (.6 + .4 * pinch), z - .35 + (h + .55) * v)
        grid('cur', 90, 40, cf, cm, solid=.006)
    tube('rod', [(x - w / 2 - .3, y - .22, z + h + .19), (x, y - .22, z + h + .19), (x + w / 2 + .3, y - .22, z + h + .19)], .016, mat('gold', '#d9a441', .22, metal=1))


def build():
    fl = wood('floor', '#8a5a3c', '#c08a5c', .35, 1, 'y', .4)
    for i in range(60):
        box('fb', (.128, 8, .03), (-4 + i * .13, 0, -.015), fl, .003, seg=1)
    wall = mat('walld', '#e8c893', .88, bump=.05, bscale=60)
    tr = mat('trim', '#fbf3e8', .42, coat=.12)
    Y = 2.75
    # wall in pieces, leaving the window open
    wx, ww, wz, wh = -1.35, 1.25, 1.0, 1.35
    box('wl', (3.0, .1, 3.4), (wx - ww / 2 - 1.5, Y + .06, 1.7), wall, 0)
    box('wr', (6.0, .1, 2.2), (wx + ww / 2 + 3.0, Y + .06, 1.5 + 1.1), wall, 0)
    box('wra', (.75, .1, 1.5), (wx + ww / 2 + .375, Y + .06, .75), wall, 0)
    box('wrb', (3, .1, 1.5), (3.55, Y + .06, .75), wall, 0)
    box('wb', (ww, .1, wz), (wx, Y + .06, wz / 2), wall, 0)
    box('wt', (ww, .1, 1.2), (wx, Y + .06, wz + wh + .6), wall, 0)
    winter_window(wx, Y, wz, ww, wh)
    box('sk', (12, .05, .16), (0, Y - .0, .08), tr, .01)
    fx = .98
    fireplace(fx, Y - .12)
    fire(fx, Y + .08, .1, 1.5)
    swag(fx - 1.2, fx + 1.2, Y - .3, 1.45, 420, .11, 3)
    for cx, h in ((fx - .95, .2), (fx - .8, .13), (fx + .86, .15), (fx + 1.0, .22)):
        candle(cx, Y - .2, h, 1.475)
    # round mirror over the mantel
    lathe('mir', [(.36, 0), (.42, .01), (.43, .03), (.41, .05), (.37, .05), (.36, .03), (.001, .03)], (fx, Y - .0, 2.03), mat('gold', '#d9a441', .22, metal=1), 80, (pi / 2, 0, 0), cap=False)
    lathe('mirg', [(.362, .034), (.001, .0345)], (fx, Y, 2.03), mat('mirror', '#e8ecf5', .04, metal=1), 80, (pi / 2, 0, 0))
    # table with cloth
    TL, TW = 3.5, 1.3
    ty = .05
    cl = mat('cloth', '#f7f0e6', .9, sheen=.25, bump=.25, bscale=260)
    def cloth(u, v):
        x, y = (u - .5) * (TW + .5), (v - .5) * (TL + .5)
        hx, hy = TW / 2, TL / 2
        ox, oy = max(0, abs(x) - hx), max(0, abs(y) - hy)
        px, py = math.copysign(min(abs(x), hx + .012), x), math.copysign(min(abs(y), hy + .012), y)
        d = max(ox, oy)
        z = TH - d
        if ox > 0:
            px += math.copysign(.03 * math.sin(y * 15) * min(1, ox * 6) * ox * 3 + ox * .18, x)
        if oy > 0:
            py += math.copysign(.03 * math.sin(x * 15) * min(1, oy * 6) * oy * 3 + oy * .18, y)
        return (px, py + ty, z)
    grid('cloth', 160, 330, cloth, cl, solid=.004)
    rn = mat('runner', '#a8474f', .92, sheen=.35, bump=.4, bscale=200)
    rn2 = mat('runner2', '#e7c98c', .9, sheen=.35, bump=.4, bscale=200)
    def run(w0, w1, z):
        return lambda u, v: (w0 + (w1 - w0) * u, ty + (v - .5) * TL, TH + z)
    grid('run', 4, 40, run(-.21, .21, .003), rn, solid=.002)
    for s in (-1, 1):
        grid('run2', 3, 40, run(s * .185, s * .165, .0048), rn2, solid=.001)
    for sx in (-.5, .5):
        for sy in (-1.5, 1.5):
            box('tl', (.08, .08, .72), (sx, sy + ty, .36), wood('chw', '#6b4029', '#99633f', .38, 1.3, 'z', .35), .012)
    # places
    cols = ['#5f9189', '#c9736c', '#d8a94e', '#80617f']
    ys = [-1.22, -.62, -.02, .58, 1.18]
    for i, y in enumerate(ys):
        for sx in (-1, 1):
            plate(sx * .44, y + ty, sx * pi / 2, i + (sx > 0))
            glass(sx * .275, y + ty + sx * .16, drink='#c23a48' if (i + (sx > 0)) % 2 else '#f0b040', lvl=.5)
            chair(sx * (1.0 + (.06 if i % 2 else 0)), y + ty, -sx * pi / 2, cols[(i + (sx > 0) * 2) % 4])
    chair(0, 2.12 + ty, 0, cols[1])
    # dishes on the runner
    roast(0.0, -.92 + ty, TH + .006, .06)
    ch = mat('china', '#fbf7f0', .18, coat=.6)
    candle(-.0, -.36 + ty, .22)
    candle(.0, .92 + ty, .24)
    # gravy boat
    e = empty('gr', (.05, -.1 + ty, TH + .006), (0, 0, 2.6), 1.0)
    lathe('gs', [(.05, 0), (.085, .008), (.09, .012), (.05, .006), (.001, .006)], (0, 0, 0), ch, 48, scale=(1.35, .9, 1), parent=e)
    lathe('gb', [(.03, .008), (.028, .02), (.045, .035), (.056, .06), (.06, .085), (.057, .085), (.05, .06), (.001, .05)], (0, 0, 0), ch, 48, scale=(1.45, .85, 1), parent=e)
    lathe('gg', [(.054, .072), (.001, .073)], (0, 0, 0), mat('gravy', '#6a3416', .12, coat=.8), 48, scale=(1.43, .83, 1), parent=e)
    tube('gh', [(-.075, 0, .08), (-.11, 0, .085), (-.115, 0, .05), (-.07, 0, .03)], .006, ch, parent=e)
    sphere('gsp', .022, (.083, 0, .08), ch, (1.6, .8, .5), (0, -.3, 0), parent=e)
    # bowls: mash, peas, rolls
    rnd = random.Random(12)
    for (bx, by, kind) in ((-.03, .24, 'mash'), (.03, .58, 'peas'), (0, 1.3, 'rolls')):
        lathe('bw', [(.05, 0), (.055, .008), (.1, .04), (.122, .075), (.118, .076), (.096, .044), (.001, .02)], (bx, by + ty, TH + .006), mat('rim', '#4f8178', .2, coat=.6) if kind != 'peas' else ch, 60)
        if kind == 'mash':
            o = sphere('ms', .11, (bx, by + ty, TH + .07), mat('mash', '#f6e3ae', .6, sss=.3), (1, 1, .45), seg=48)
            displace(o, .04, .05)
            box('btr', (.03, .03, .012), (bx, by + ty, TH + .125), mat('butter', '#f7d25c', .3, coat=.4), .004, (.1, .1, .4))
        elif kind == 'peas':
            pm = mat('pea', '#7fa845', .35, coat=.4)
            for i in range(170):
                r, a = .1 * math.sqrt(rnd.random()), rnd.random() * 6.3
                sphere('pe', .0095, (bx + r * math.cos(a), by + ty + r * math.sin(a), TH + .066 + .04 * (1 - (r / .1) ** 2) + rnd.uniform(0, .006)), pm, seg=10)
        else:
            for i in range(6):
                a = i * 1.05
                o = sphere('ro', .05, (bx + .055 * math.cos(a), by + ty + .055 * math.sin(a), TH + .085 + (.03 if i == 5 else 0)), mat('roll', '#d99a4e', .45, var=.7, vscale=8, color2='#a9662a', coat=.2), (1, 1, .8), seg=28)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reset(3)
    build()
    world([(-1, '#d8c3b0'), (0, '#efd9c4'), (1, '#f6e9da')], .38)
    area((-2.4, -2.6, 2.9), (.1, -.5, .8), 1.5, 105, '#ffd9ac')
    area((.1, .3, 2.7), (.0, -.1, .7), .9, 52, '#ffce96')
    area((2.8, -1.4, 2.2), (0, -.4, .8), 1.2, 30, '#d5dbff')
    c = camera((-.62, -2.72, 1.62), (.02, -.1, .86), 34, (0, -.92, .85), 3.2)
    c.data.shift_x = -.13
    setup(int(a[0]), int(a[1]), int(a[2]), exposure=.15)
    if len(a) > 4:      # only a part of the picture: x0,x1,y0,y1 in 0..1 from the lower left corner
        r = bpy.context.scene.render
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [float(q) for q in a[4].split(',')]
    render(a[3])
