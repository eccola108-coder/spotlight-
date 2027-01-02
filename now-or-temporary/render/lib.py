"""Small modelling kit for the rooms of "Now or temporary?" (Blender as a Python module, Cycles on the CPU)."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, noise

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.environ.get('TEX', os.path.join(HERE, 'tex'))
FONTS = os.environ.get('FONTS', os.path.join(HERE, 'fonts'))
pi = math.pi


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
    return bpy.context.scene


_mats = {}


def mat(color, rough=.55, metal=0, sheen=0, coat=0, bump=0, bscale=200, emit=0, trans=0, sss=0, alpha=1, spec=.5, vary=0, vscale=3):
    key = (color, rough, metal, sheen, coat, bump, bscale, emit, trans, sss, alpha, spec, vary, vscale)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new('m%d' % len(_mats))
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    c = srgb(color)
    I = b.inputs
    I['Base Color'].default_value = (*c, 1)
    I['Roughness'].default_value = rough
    I['Metallic'].default_value = metal
    I['Specular IOR Level'].default_value = spec
    if sheen:
        I['Sheen Weight'].default_value = sheen
        I['Sheen Roughness'].default_value = .4
    if coat:
        I['Coat Weight'].default_value = coat
        I['Coat Roughness'].default_value = .12
    if trans:
        I['Transmission Weight'].default_value = trans
    if sss:
        I['Subsurface Weight'].default_value = sss
        I['Subsurface Radius'].default_value = (1, .35, .2)
        I['Subsurface Scale'].default_value = .02
    if emit:
        I['Emission Color'].default_value = (*c, 1)
        I['Emission Strength'].default_value = emit
    I['Alpha'].default_value = alpha
    if vary:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = vscale
        n.inputs['Detail'].default_value = 5
        t = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(t.outputs['Object'], n.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = .3
        r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = (*[x * (1 - vary) for x in c], 1)
        r.color_ramp.elements[1].color = (*[min(1, x * (1 + vary)) for x in c], 1)
        nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
        nt.links.new(r.outputs['Color'], I['Base Color'])
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = bscale
        n.inputs['Detail'].default_value = 4
        t = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(t.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .002
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], I['Normal'])
    _mats[key] = m
    return m


def wood(dark, light, scale=1.0, rough=.42, axis='X', coat=.15):
    key = ('wood', dark, light, scale, rough, axis, coat)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new('wood')
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    t = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    s = [14 * scale] * 3
    s['XYZ'.index(axis)] = .9 * scale
    mp.inputs['Scale'].default_value = s
    L.new(t.outputs['Object'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.6
    n.inputs['Detail'].default_value = 8
    n.inputs['Distortion'].default_value = 1.1
    L.new(mp.outputs['Vector'], n.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = .32
    r.color_ramp.elements[1].position = .68
    r.color_ramp.elements[0].color = (*srgb(dark), 1)
    r.color_ramp.elements[1].color = (*srgb(light), 1)
    L.new(n.outputs['Fac'], r.inputs['Fac'])
    L.new(r.outputs['Color'], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .12
    bp.inputs['Distance'].default_value = .002
    L.new(n.outputs['Fac'], bp.inputs['Height'])
    L.new(bp.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .2
    _mats[key] = m
    return m


def pic(file, rough=.7, emit=0):
    key = ('pic', file, rough, emit)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new('pic')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.join(TEX, file))
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if emit:
        nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m
    return m


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def obj(name, me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, parent=None):
    o = bpy.data.objects.new(name, me)
    link(o)
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def empty(loc=(0, 0, 0), rot=(0, 0, 0), parent=None, scale=1):
    o = bpy.data.objects.new('e', None)
    link(o)
    o.location = loc
    o.rotation_euler = rot
    o.scale = (scale,) * 3
    if parent:
        o.parent = parent
    return o


def box(size, loc=(0, 0, 0), m=None, bevel=.006, rot=(0, 0, 0), parent=None, seg=3):
    """loc is the centre."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    b = min(bevel, min(size) * .49)
    if b > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('box')
    bm.to_mesh(me)
    bm.free()
    o = obj('box', me, m, loc, rot, parent=parent)
    w = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    w.keep_sharp = False
    return o


def quad(w, h, loc, m, rot=(0, 0, 0), parent=None):
    """A picture facing -y (upright), w wide and h high, centre at loc."""
    me = bpy.data.meshes.new('quad')
    me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    return obj('quad', me, m, loc, rot, False, parent)


def lathe(profile, loc=(0, 0, 0), m=None, seg=64, rot=(0, 0, 0), parent=None, sub=0, scale=(1, 1, 1)):
    """profile: (radius, z) from bottom to top."""
    vs, fs = [], []
    n = len(profile)
    for r, z in profile:
        for k in range(seg):
            a = 2 * pi * k / seg
            vs.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    me = bpy.data.meshes.new('lathe')
    me.from_pydata(vs, [], fs)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = obj('lathe', me, m, loc, rot, parent=parent)
    o.scale = scale
    if sub:
        s = o.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = sub
    else:
        e = o.modifiers.new('e', 'EDGE_SPLIT')
        e.split_angle = math.radians(50)
    return o


def loft(rings, m=None, seg=32, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, sub=1, power=2.0, cap=True):
    """rings: (cx, cy, z, rx, ry) ; power>2 gives squarer sections."""
    vs, fs = [], []
    for cx, cy, z, rx, ry in rings:
        for k in range(seg):
            a = 2 * pi * k / seg
            c, s = math.cos(a), math.sin(a)
            vs.append((cx + rx * math.copysign(abs(c) ** (2 / power), c), cy + ry * math.copysign(abs(s) ** (2 / power), s), z))
    for i in range(len(rings) - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    if cap:
        fs.append(tuple(reversed(range(seg))))
        fs.append(tuple((len(rings) - 1) * seg + k for k in range(seg)))
    me = bpy.data.meshes.new('loft')
    me.from_pydata(vs, [], fs)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = obj('loft', me, m, loc, rot, parent=parent)
    if sub:
        s = o.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = sub
    return o


def ball(r, loc=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), parent=None, seg=48):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    me = bpy.data.meshes.new('ball')
    bm.to_mesh(me)
    bm.free()
    o = obj('ball', me, m, loc, rot, parent=parent)
    o.scale = scale
    return o


def tube(pts, r, m=None, parent=None, cyclic=False, res=8, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, caps=True):
    """pts: (x,y,z) or (x,y,z,radius factor)"""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 6
    cu.use_fill_caps = caps
    cu.resolution_u = res
    if smooth:
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(len(pts) - 1)
        for p, q in zip(sp.bezier_points, pts):
            p.co = q[:3]
            p.radius = q[3] if len(q) > 3 else 1
            p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts):
            p.co = (*q[:3], 1)
            p.radius = q[3] if len(q) > 3 else 1
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new('tube', cu)
    link(o)
    o.location = loc
    o.rotation_euler = rot
    if m:
        cu.materials.append(m)
    if parent:
        o.parent = parent
    return o


def text(s, size, loc, m, rot=(pi / 2, 0, 0), depth=.002, weight=700, align='CENTER', parent=None, bevel=0, sub='latin'):
    cu = bpy.data.curves.new('text', 'FONT')
    cu.body = s
    cu.size = size
    cu.extrude = depth
    cu.bevel_depth = bevel
    cu.align_x = align
    cu.align_y = 'CENTER'
    path = os.path.join(FONTS, f'onest-{sub}-{weight}.ttf')
    cu.font = bpy.data.fonts.load(path, check_existing=True)
    cu.materials.append(m)
    o = bpy.data.objects.new('text', cu)
    link(o)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def grid(w, h, nx, ny, f, m, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, thick=0, sub=1, uv=False):
    """Cloth-like sheet: f(u,v) -> (x,y,z), u,v in 0..1."""
    vs = [f(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    fs = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    me = bpy.data.meshes.new('grid')
    me.from_pydata([(x * w, y * h, z) if False else (x, y, z) for x, y, z in vs], [], fs)
    if uv:
        l = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices:
                vi = me.loops[li].vertex_index
                l.data[li].uv = ((vi % (nx + 1)) / nx, (vi // (nx + 1)) / ny)
    o = obj('grid', me, m, loc, rot, parent=parent)
    if thick:
        s = o.modifiers.new('t', 'SOLIDIFY')
        s.thickness = thick
    if sub:
        s = o.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = sub
    return o


def curtain(x0, x1, z0, z1, y, m, folds=7, depth=.045, gather=None, seed=1):
    """gather: fraction of the height where a tie pulls the cloth to x0."""
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    w = x1 - x0

    def f(u, v):
        x = x0 + w * u
        if gather:
            pull = math.exp(-((v - gather) / .17) ** 2) * .62
            low = .28 * max(0, 1 - v / gather) if v < gather else 0
            x = x0 + w * u * (1 - pull) * (1 - low * .3)
        a = u * folds * 2 * pi
        d = depth * (1 - .5 * (gather is not None) * math.exp(-((v - (gather or 0)) / .12) ** 2))
        yy = y + d * math.sin(a + .5 * math.sin(v * 3 + ph[0])) + .3 * d * math.sin(2.3 * a + ph[1] + v * 2)
        return (x, yy, z0 + (z1 - z0) * v)
    return grid(1, 1, folds * 12, 26, f, m, thick=.003, sub=1)


def wall_window(y, x0, x1, z0, z1, wx0, wx1, wz0, wz1, m, t=.22):
    """Wall at y (front face), with a hole."""
    yc = y + t / 2
    box((wx0 - x0, t, z1 - z0), ((x0 + wx0) / 2, yc, (z0 + z1) / 2), m, 0)
    box((x1 - wx1, t, z1 - z0), ((x1 + wx1) / 2, yc, (z0 + z1) / 2), m, 0)
    box((wx1 - wx0, t, z1 - wz1), ((wx0 + wx1) / 2, yc, (z1 + wz1) / 2), m, 0)
    box((wx1 - wx0, t, wz0 - z0), ((wx0 + wx1) / 2, yc, (z0 + wz0) / 2), m, 0)


def frame(y, wx0, wx1, wz0, wz1, m, nx=2, nz=2, bar=.045, fr=.07, sill=True, d=.06):
    w, h = wx1 - wx0, wz1 - wz0
    cx, cz = (wx0 + wx1) / 2, (wz0 + wz1) / 2
    y -= .012                    # a little in front of the wall: two faces in one plane come out black
    for s in (-1, 1):
        box((fr, d, h + fr), (cx + s * w / 2, y, cz), m, .01)
        box((w + fr + .006, d, fr + .006), (cx, y - .004, cz + s * h / 2), m, .01)
    for i in range(1, nx):
        box((bar, d * .8, h), (wx0 + w * i / nx, y, cz), m, .008)
    for j in range(1, nz):
        box((w, d * .8, bar * .8), (cx, y - .004, wz0 + h * j / nz), m, .008)
    if sill:
        box((w + .26, .24, .035), (cx, y - .1, wz0 - .03), m, .012)


def sky(top, bottom, strength=1.0, light=None, lstrength=None):
    """What the camera sees through the window (gradient) and a separate even light for the room."""
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    N, L = nt.nodes, nt.links
    bg = N['Background']
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Generated'], sep.inputs[0])
    mr = N.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -.02
    mr.inputs['From Max'].default_value = .3
    L.new(sep.outputs['Z'], mr.inputs['Value'])
    r = N.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*srgb(bottom), 1)
    r.color_ramp.elements[1].color = (*srgb(top), 1)
    L.new(mr.outputs['Result'], r.inputs['Fac'])
    L.new(r.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    bg2 = N.new('ShaderNodeBackground')
    bg2.inputs['Color'].default_value = (*srgb(light or bottom), 1)
    bg2.inputs['Strength'].default_value = lstrength if lstrength is not None else strength
    lp = N.new('ShaderNodeLightPath')
    mx = N.new('ShaderNodeMixShader')
    L.new(lp.outputs['Is Camera Ray'], mx.inputs[0])
    L.new(bg2.outputs[0], mx.inputs[1])
    L.new(bg.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], N['World Output'].inputs['Surface'])


def sun(az, el, strength, color='#ffe2b8', size=1.2):
    """az: degrees, 0 = from straight behind the window (shining to the camera), + = from the right."""
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy = strength
    l.angle = math.radians(size)
    l.color = srgb(color)
    o = bpy.data.objects.new('sun', l)
    link(o)
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o


def area(loc, target, size, power, color='#ffffff', size_y=None, cam=False):
    l = bpy.data.lights.new('area', 'AREA')
    l.energy = power
    l.size = size
    if size_y:
        l.shape = 'RECTANGLE'
        l.size_y = size_y
    l.color = srgb(color)
    o = bpy.data.objects.new('area', l)
    link(o)
    o.location = loc
    o.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat('Z', 'Y').to_euler()
    o.visible_camera = cam
    return o


def point(loc, power, color='#ffd9a0', r=.05):
    l = bpy.data.lights.new('p', 'POINT')
    l.energy = power
    l.shadow_soft_size = r
    l.color = srgb(color)
    o = bpy.data.objects.new('p', l)
    link(o)
    o.location = loc
    return o


def camera(loc, target, lens=35, shift=(0, 0), fstop=0, focus=None, ortho=0):
    c = bpy.data.cameras.new('cam')
    c.lens = lens
    c.shift_x, c.shift_y = shift
    if ortho:
        c.type = 'ORTHO'
        c.ortho_scale = ortho
    o = bpy.data.objects.new('cam', c)
    link(o)
    o.location = loc
    o.rotation_euler = (Vector(loc) - Vector(target)).to_track_quat('Z', 'Y').to_euler()
    if fstop:
        c.dof.use_dof = True
        c.dof.aperture_fstop = fstop
        c.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    bpy.context.scene.camera = o
    return o


def render(path, w=1920, h=1280, samples=96, exposure=0, look='AgX - Medium High Contrast', film=False, border=None, crop=True):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 6
    s.cycles.diffuse_bounces = 4
    s.cycles.glossy_bounces = 3
    s.cycles.transmission_bounces = 6
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    s.render.film_transparent = film
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = look
    except TypeError:
        pass
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if film else 'RGB'
    s.render.use_persistent_data = False
    if border:
        s.render.use_border = True
        s.render.use_crop_to_border = crop
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = border
    else:
        s.render.use_border = False
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ---------- things that several rooms share ----------

def mug(loc, color, r=.04, h=.088, rot=0, parent=None, drink='#4a2c1c'):
    m = mat(color, .28, coat=.4)
    e = empty(loc, (0, 0, rot), parent)
    lathe([(0, 0), (r * .86, 0), (r * .95, .004), (r, .02), (r, h - .003), (r * .975, h), (r * .93, h - .003), (r * .92, .01), (0, .008)], m=m, parent=e, seg=48)
    lathe([(0, h * .8), (r * .925, h * .8)], m=mat(drink, .15), parent=e)
    tube([(r * .95, 0, h * .78), (r * 1.55, 0, h * .76), (r * 1.72, 0, h * .5), (r * 1.45, 0, h * .24), (r * .95, 0, h * .2)], .0062, m, parent=e)
    return e


def book(size, loc, color, rot=(0, 0, 0), parent=None, page='#f4ecdc', label=None, label_color='#f6efe2'):
    """size = (width along the spine-to-edge, length, thickness); lies flat."""
    w, l, t = size
    e = empty(loc, rot, parent)
    c = mat(color, .6, bump=.15, bscale=600)
    box((w - .006, l - .008, t - .006), (.002, 0, t / 2), mat(page, .9), .001, parent=e)
    box((w, l, .003), (0, 0, .0015), c, .001, parent=e)
    box((w, l, .003), (0, 0, t - .0015), c, .001, parent=e)
    box((.004, l, t), (-w / 2, 0, t / 2), c, .0018, parent=e)
    if label:
        text(label, t * .62, (-w / 2 - .0025, 0, t / 2), mat(label_color, .6), rot=(pi / 2, 0, -pi / 2), depth=.0002, parent=e)
    return e


def leafy(loc, r, color, n=60, seed=1, parent=None, leaf=.05, squash=1.0):
    """A round bush of leaves."""
    rnd = random.Random(seed)
    e = empty(loc, parent=parent)
    me = bpy.data.meshes.new('leaf')
    me.from_pydata([(0, 0, 0), (.33, .5, .06), (0, 1, 0), (-.33, .5, .06)], [], [(0, 1, 2, 3)])
    cols = [mat(color, .6, vary=.0), mat(shade(color, 1.18), .6), mat(shade(color, .8), .6)]
    for i in range(n):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * r * rnd.uniform(.55, 1)
        m2 = me.copy()
        o = obj('leaf', m2, cols[i % 3], (v.x, v.y, v.z * squash), (rnd.uniform(0, 6), rnd.uniform(0, 6), rnd.uniform(0, 6)), parent=e)
        o.scale = (leaf * rnd.uniform(.7, 1.3),) * 3
    return e


def shade(h, k):
    h = h.lstrip('#')
    return '#' + ''.join('%02x' % max(0, min(255, int(int(h[i:i + 2], 16) * k))) for i in (0, 2, 4))


def tree(loc, h, stage, seed=1, crown=None):
    """stage: 0 bare with blossom, 1 young leaves, 2 full summer green."""
    rnd = random.Random(seed)
    bark = mat('#6b5140', .9)
    e = empty(loc)
    tube([(0, 0, 0, 1.3), (.02 * h, 0, .25 * h, 1), (-.01 * h, 0, .5 * h, .8), (0, 0, .8 * h, .3)], .028 * h, bark, parent=e)
    cols = {0: ('#f0c3cb', '#f7dcdd', '#e7a9b6'), 1: ('#a9c47a', '#bfd28c', '#93b268'), 2: ('#5f8f4e', '#76a45c', '#4d7a43')}[stage]
    n = {0: 5200, 1: 4600, 2: 6000}[stage]
    if stage:
        shape = ((0, 0, 0), (.3, .28, .06), (.36, .6, .08), (0, 1.15, 0), (-.36, .6, .08), (-.3, .28, .06))
    else:                        # a blossom with five petals
        shape = [(math.sin(j * pi / 5) * (.34, .56)[j % 2], math.cos(j * pi / 5) * (.34, .56)[j % 2], (0, .14)[j % 2]) for j in range(10)]
    me = bpy.data.meshes.new('l')
    vs, fs, mi = [], [], []
    R = (crown or .3) * h
    blobs = [(0, 0, .78, 1)] + [(rnd.uniform(-.24, .24), rnd.uniform(-.2, .2), rnd.uniform(.58, .92), rnd.uniform(.5, .75)) for _ in range(7)]
    for i in range(n):
        bx, by, bz, br = rnd.choice(blobs)
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * R * br * rnd.uniform(.5, 1)
        c = Vector((bx * h, by * h, bz * h)) + d
        s = h * .024 * rnd.uniform(.7, 1.4)
        q = Matrix.Rotation(rnd.uniform(0, 6.28), 3, Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized())
        b = len(vs)
        for p in shape:
            vs.append(c + q @ (Vector(p) * s))
        fs.append(tuple(range(b, b + len(shape))))
        mi.append(rnd.randrange(3))
    me.from_pydata(vs, [], fs)
    for c in cols:
        me.materials.append(mat(c, .7, sss=.0))
    for p, k in zip(me.polygons, mi):
        p.material_index = k
    o = bpy.data.objects.new('crown', me)
    link(o)
    o.parent = e
    if stage == 0:
        for k in range(7):
            a = k / 7 * 6.28
            tube([(0, 0, .4 * h, 1), (math.cos(a) * .12 * h, math.sin(a) * .1 * h, .6 * h, .7), (math.cos(a) * .25 * h, math.sin(a) * .2 * h, .78 * h, .2)], .012 * h, bark, parent=e)
    return e


def cloud(loc, s, seed=1, color='#ffffff', strength=.9):
    rnd = random.Random(seed)
    m = mat(color, 1, emit=strength, spec=0)
    for i in range(9):
        x = rnd.uniform(-1, 1)
        ball(s * (.55 - .3 * abs(x)) * rnd.uniform(.8, 1.1), (loc[0] + x * s, loc[1], loc[2] + rnd.uniform(0, .2) * s), m, (1.25, .3, .8), seg=32)


def merge(objs, m, parent, voxel=.0075, smooth=7):
    """Body and sleeves become one piece of cloth without seams."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_local)
        bm.from_mesh(me)
    me = bpy.data.meshes.new('cloth')
    bm.to_mesh(me)
    bm.free()
    for o in objs:
        bpy.data.objects.remove(o)
    me.materials.clear()
    o = obj('cloth', me, m, parent=parent)
    for p in me.polygons:
        p.material_index = 0
    r = o.modifiers.new('r', 'REMESH')
    r.mode = 'VOXEL'
    r.voxel_size = voxel
    r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH')
    s.factor = .5
    s.iterations = smooth
    return o


def person_back(loc, rot, shirt, hair, skin='#e8b898', long_hair=False, lean=.10, scale=1.0, arms=((-.24, .36, -.04), (.20, .38, -.04)), collar=True, band=None, pants='#4a5468'):
    """A seated person seen from behind: origin on the seat, facing +y. arms = where the wrists rest."""
    e = empty(loc, rot, scale=scale)
    ms = mat(shirt, .85, sheen=.3, bump=.25, bscale=900)
    sk = mat(skin, .5, sss=.15)
    L = lean
    body = [loft([(0, -.02, -.02, .175, .135), (0, -.02, .05, .182, .14), (0, L * .2, .17, .168, .122), (0, L * .5, .29, .185, .128), (0, L * .8, .39, .202, .128), (0, L, .455, .188, .108), (0, L * 1.1, .495, .125, .082), (0, L * 1.15, .52, .066, .06), (0, L * 1.18, .535, .058, .054)], ms, parent=e, sub=2, power=2.3)]
    nz = .52
    hy = L * 1.35
    tube([(0, L * 1.12, .5, 1), (0, hy, .61, .95)], .05, sk, parent=e)
    if collar:
        cm = mat(shade(shirt, 1.12), .8, sheen=.2)
        loft([(0, L * 1.1, .497, .082, .07), (0, L * 1.16, .52, .078, .068), (0, L * 1.22, .548, .066, .06), (0, L * 1.22, .549, .058, .052)], cm, parent=e, sub=1, cap=False)
    for s, (ax, ay, az) in zip((-1, 1), arms):
        sh = (s * .185, L * .95, .425)
        el = (s * .285, L + .07, .19)
        body.append(tube([(*sh, 1.22), (*el, 1.02), (ax * .6 + el[0] * .4, ay * .6 + el[1] * .4, (az + .21) * .6 + el[2] * .4 - .004, .84), (ax, ay, az + .21, .64)], .056, ms, parent=e, res=18))
        ball(.036, (ax, ay + .05, az + .208), sk, (.9, 1.35, .55), parent=e)
    merge(body, ms, e)
    # head
    hz = .70
    ball(.108, (0, hy + .012, hz), sk, (.94, 1.02, 1.14), parent=e)
    for s in (-1, 1):
        ball(.027, (s * .104, hy + .015, hz - .012), sk, (.45, .8, 1.2), (0, 0, s * .3), parent=e)
    hm = mat(hair, .48, sheen=.25, spec=.4)
    hair_cap(hy, hz, hm, e, long_hair)
    if long_hair:       # a ponytail
        bx, by, bz = 0, hy - .135, hz + .035
        ball(.024, (bx, by + .012, bz), mat(band or '#c8685a', .5), (1.25, .8, 1.25), parent=e)
        for i in range(26):
            a = i * 2.399
            q = .021 * math.sqrt(i / 26)
            dx, dz = math.cos(a) * q, math.sin(a) * q
            tube([(bx + dx * .5, by, bz + dz * .5, .7), (bx + dx * 1.6, by - .05 + dz * .4, bz - .03 + dz, 1.25), (bx + dx * 2.1, by - .055 + dz * .8, bz - .13, 1.3), (bx + dx * 1.3, by - .03 + dz * .4, bz - .235 - .02 * math.cos(a * 3), .25)], .0095, hm, parent=e, res=10)
    # legs
    pm = mat(pants, .85, sheen=.2)
    for s in (-1, 1):
        tube([(s * .09, 0, .03, 1.15), (s * .11, .22, .035, 1.05), (s * .12, .42, .02, .95), (s * .12, .46, -.2, .8), (s * .12, .44, -.42, .7)], .078, pm, parent=e, res=12)
    return e


def hair_cap(hy, hz, m, e, long_hair):
    """Hair as a shell with combed strands."""
    seg, rows = 120, 40
    vs, fs = [], []
    for j in range(rows + 1):
        v = j / rows
        for i in range(seg):
            a = 2 * pi * i / seg
            back = (1 - math.sin(a)) / 2      # 1 at the back (-y), 0 at the face
            tmax = .36 * pi + .36 * pi * back ** .8
            if not long_hair:
                side = abs(math.cos(a)) ** 6
                tmax -= side * .05 * pi
            t = v * tmax
            r = .1175
            strand = .0016 * math.sin(a * 34 + 4 * math.sin(t * 2.2)) + .0011 * math.sin(a * 71 + t * 5)
            puff = .006 * math.sin(t) + (.004 * math.sin(3 * a + 1))
            rr = r + (strand + puff) * min(1, v * 4) - .006 * max(0, v - .92) / .08
            vs.append((rr * math.sin(t) * math.cos(a) * .97, rr * math.sin(t) * math.sin(a) * 1.05 + hy + .008, rr * math.cos(t) * 1.15 + hz + .002))
    for j in range(rows):
        for i in range(seg):
            i2 = (i + 1) % seg
            fs.append((j * seg + i, (j + 1) * seg + i, (j + 1) * seg + i2, j * seg + i2))
    me = bpy.data.meshes.new('hair')
    me.from_pydata(vs, [], fs)
    o = obj('hair', me, m, parent=e)
    s = o.modifiers.new('t', 'SOLIDIFY')
    s.thickness = .006
    s.offset = -1
    return o


def wall_clock(loc, hour, r=.17, rim='#b98a5f', minute=0, rot=(0, 0, 0)):
    """Faces -y."""
    e = empty(loc, rot)
    lathe([(0, 0), (r, 0), (r * 1.06, .012), (r * 1.06, .03), (r * .97, .036), (r * .95, .022), (0, .022)], m=mat(rim, .4, coat=.3), rot=(pi / 2, 0, 0), parent=e)
    lathe([(0, .0225), (r * .95, .0225)], m=mat('#fbf8f1', .7), rot=(pi / 2, 0, 0), parent=e)
    ink = mat('#3d3552', .5)
    for i in range(12):
        a = i * pi / 6
        box((.006 if i % 3 else .011, .003, r * (.1 if i % 3 else .17)), (math.sin(a) * r * .8, -.024, math.cos(a) * r * .8), ink, .001, (0, a, 0), e)
    for a, L, w in (((hour + minute / 60) * pi / 6, .5, .013), (minute * pi / 30, .74, .009)):
        box((w, .003, r * L), (math.sin(a) * r * L * .45, -.028, math.cos(a) * r * L * .45), ink, .001, (0, a, 0), e)
    ball(r * .06, (0, -.028, 0), ink, parent=e, seg=16)
    return e


def hills(y, z, color, seed=1, amp=3, span=160):
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6) for _ in range(4)]
    grid(1, 1, 80, 2, lambda u, v: ((u - .5) * span, y, z - 6 + v * (6 + amp * (.5 + .3 * math.sin(u * 9 + ph[0]) + .2 * math.sin(u * 21 + ph[1])))), mat(color, 1), sub=0)


def house(loc, w, h, wall, roof, door, seed=1, rot=0, lit=False):
    """A small English town house, front to -y, ground at loc.z"""
    rnd = random.Random(seed)
    e = empty(loc, (0, 0, rot))
    d = w * .9
    mw, mr, wh, gl = mat(wall, .9, bump=.3, bscale=30), mat(roof, .85, bump=.5, bscale=18), mat('#f5f1e8', .6), mat('#5d7486' if not lit else '#ffcf86', .12, emit=0 if not lit else 2.2)
    box((w, d, h), (0, d / 2, h / 2), mw, .03, parent=e)
    rh = w * .42
    me = bpy.data.meshes.new('roof')
    o = w * .06
    me.from_pydata([(-w / 2 - o, -o * 1.6, h - .05), (w / 2 + o, -o * 1.6, h - .05), (w / 2 + o, d + o, h - .05), (-w / 2 - o, d + o, h - .05), (-w / 2 - o, d / 2, h + rh), (w / 2 + o, d / 2, h + rh)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (3, 2, 1, 0)])
    obj('roof', me, mr, parent=e, smooth=False)
    box((w * .14, w * .14, rh * .8), (w * .28, d * .42, h + rh * .95), mat('#a8705a', .9), .02, parent=e)
    for x in (-.03, .03):
        lathe([(0, 0), (w * .022, 0), (w * .018, w * .07), (0, w * .07)], (w * (.28 + x), d * .42, h + rh * 1.35), mat('#c98a62', .9), parent=e, seg=16)
    def win(x, z, ww, wh_):
        box((ww + .16, .1, wh_ + .16), (x, -.02, z), wh, .02, parent=e)
        box((ww, .1, wh_), (x, -.05, z), gl, .01, parent=e)
        box((.05, .1, wh_), (x, -.075, z), wh, .005, parent=e)
        box((ww, .1, .05), (x, -.075, z), wh, .005, parent=e)
        box((ww + .3, .22, .08), (x, -.1, z - wh_ / 2 - .1), wh, .02, parent=e)
    for x in (-.25, .25):
        win(w * x, h * .74, w * .2, h * .24)
    win(w * .2, h * .3, w * .3, h * .26)
    box((w * .25, .1, h * .44), (-w * .24, -.02, h * .22), wh, .02, parent=e)
    box((w * .19, .1, h * .39), (-w * .24, -.06, h * .195), mat(door, .35, coat=.4), .02, parent=e)
    ball(w * .012, (-w * .17, -.13, h * .19), mat('#d8b060', .3, 1), parent=e, seg=12)
    box((w * .32, .4, .1), (-w * .24, -.2, .05), mat('#cfc8bc', .9), .02, parent=e)
    return e
