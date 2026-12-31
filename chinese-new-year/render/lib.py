"""Small modelling kit for the scenes of the New Year's Day deck (Blender's Python module, Cycles)."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise, Euler

pi = math.pi
OUT = os.environ.get('OUT', '/tmp')


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed)
    MATS.clear()


MATS = {}


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)


def mat(name, color='#ffffff', rough=.55, metal=0, bump=0, bscale=40, var=0, vscale=3, sss=0, emit=None, estr=0,
        coat=0, sheen=0, trans=0, ior=1.45, kind='noise', color2=None, stretch=(1, 1, 1), detail=4, spec=.5, alpha=1):
    """Principled material; var mixes a second colour by noise, bump adds relief."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n = nt.nodes
    L = nt.links.new
    b = n.get('Principled BSDF')
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['IOR'].default_value = ior
    b.inputs['Alpha'].default_value = alpha
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = .08
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
        b.inputs['Sheen Roughness'].default_value = .4
    if trans:
        b.inputs['Transmission Weight'].default_value = trans
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = (.5, .35, .25)
        b.inputs['Subsurface Scale'].default_value = .05
    if emit:
        b.inputs['Emission Color'].default_value = srgb(emit)
        b.inputs['Emission Strength'].default_value = estr
    if var or bump:
        tc = n.new('ShaderNodeTexCoord')
        mp = n.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = stretch
        L(tc.outputs['Object'], mp.inputs['Vector'])
    if var:
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = vscale
        t.inputs['Detail'].default_value = 6
        L(mp.outputs['Vector'], t.inputs['Vector'])
        r = n.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = .35
        r.color_ramp.elements[1].position = .65
        c1 = srgb(color)
        c2 = srgb(color2) if color2 else tuple(x * .55 for x in c1[:3]) + (1,)
        r.color_ramp.elements[0].color = c1
        r.color_ramp.elements[1].color = tuple(c1[i] * (1 - var) + c2[i] * var for i in range(3)) + (1,)
        L(t.outputs['Fac'], r.inputs['Fac'])
        L(r.outputs['Color'], b.inputs['Base Color'])
    if bump:
        if kind == 'wave':
            t2 = n.new('ShaderNodeTexWave')
            t2.inputs['Scale'].default_value = bscale
            t2.inputs['Distortion'].default_value = 1.5
            out = t2.outputs['Fac']
        elif kind == 'voronoi':
            t2 = n.new('ShaderNodeTexVoronoi')
            t2.inputs['Scale'].default_value = bscale
            out = t2.outputs['Distance']
        else:
            t2 = n.new('ShaderNodeTexNoise')
            t2.inputs['Scale'].default_value = bscale
            t2.inputs['Detail'].default_value = detail
            out = t2.outputs['Fac']
        L(mp.outputs['Vector'], t2.inputs['Vector'])
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .02
        L(out, bp.inputs['Height'])
        L(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m
    return m


def wood(name, c1, c2, rough=.45, scale=1.0, axis='x', coat=.15, bump=.12):
    """Wood with long grain along an axis."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n = nt.nodes
    L = nt.links.new
    b = n.get('Principled BSDF')
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .2
    tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping')
    s = {'x': (.6, 9, 9), 'y': (9, .6, 9), 'z': (9, 9, .6)}[axis]
    mp.inputs['Scale'].default_value = tuple(v * scale for v in s)
    oi = n.new('ShaderNodeObjectInfo')
    va = n.new('ShaderNodeVectorMath')
    va.operation = 'ADD'
    ml = n.new('ShaderNodeMath')
    ml.operation = 'MULTIPLY'
    ml.inputs[1].default_value = 37
    L(oi.outputs['Random'], ml.inputs[0])
    L(tc.outputs['Object'], mp.inputs['Vector'])
    L(mp.outputs['Vector'], va.inputs[0])
    L(ml.outputs[0], va.inputs[1])
    t = n.new('ShaderNodeTexNoise')
    t.inputs['Scale'].default_value = 2.2
    t.inputs['Detail'].default_value = 9
    t.inputs['Distortion'].default_value = .7
    L(va.outputs[0], t.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = .33
    r.color_ramp.elements[1].position = .7
    r.color_ramp.elements[0].color = srgb(c1)
    r.color_ramp.elements[1].color = srgb(c2)
    L(t.outputs['Fac'], r.inputs['Fac'])
    L(r.outputs['Color'], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = .01
    L(t.outputs['Fac'], bp.inputs['Height'])
    L(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m
    return m


def imgmat(name, path, rough=.6, emit=0, coat=0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = n.get('Principled BSDF')
    t = n.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path)
    m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    if emit:
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m
    return m


# ---------- meshes ----------
def add(name, verts, faces, m=None, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.scale = scale
    if m:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o


def empty(name='e', loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    o.scale = (scale,) * 3 if not isinstance(scale, tuple) else scale
    if parent:
        o.parent = parent
    return o


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def bevel(o, w=.02, seg=3):
    md = o.modifiers.new('b', 'BEVEL')
    md.width = w
    md.segments = seg
    md.limit_method = 'ANGLE'
    md.harden_normals = False
    smooth(o)
    wn = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    wn.keep_sharp = True
    return o


def subsurf(o, lv=2):
    md = o.modifiers.new('s', 'SUBSURF')
    md.levels = md.render_levels = lv
    return smooth(o)


def displace(o, strength=.05, scale=1.0, kind='CLOUDS', depth=2, mid=.5):
    t = bpy.data.textures.new('t', type=kind)
    t.noise_scale = scale
    if kind == 'CLOUDS':
        t.noise_depth = depth
    md = o.modifiers.new('d', 'DISPLACE')
    md.texture = t
    md.strength = strength
    md.mid_level = mid
    md.texture_coords = 'GLOBAL'
    return o


def remesh(o, v=.02):
    md = o.modifiers.new('r', 'REMESH')
    md.mode = 'VOXEL'
    md.voxel_size = v
    md.use_smooth_shade = True
    return o


def smoothmod(o, it=8, f=.6):
    md = o.modifiers.new('sm', 'SMOOTH')
    md.iterations = it
    md.factor = f
    return o


def box(name, size, loc=(0, 0, 0), m=None, bv=.01, rot=(0, 0, 0), parent=None, seg=3):
    x, y, z = [s / 2 for s in size]
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = add(name, v, f, m, loc=loc, rot=rot, parent=parent)
    if bv:
        bevel(o, bv, seg)
    return o


def lathe(name, prof, loc=(0, 0, 0), m=None, seg=48, rot=(0, 0, 0), scale=(1, 1, 1), parent=None, sub=0, wob=None, cap=True):
    """Turn a profile [(r, z), ...] around Z."""
    v, f = [], []
    for i, (r, z) in enumerate(prof):
        for k in range(seg):
            a = 2 * pi * k / seg
            rr = r * (wob(a, i / (len(prof) - 1)) if wob else 1)
            v.append((rr * math.cos(a), rr * math.sin(a), z))
    for i in range(len(prof) - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            f.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    if cap and prof[0][0] > 1e-5:
        f.append(tuple(reversed(range(seg))))
    if cap and prof[-1][0] > 1e-5:
        f.append(tuple((len(prof) - 1) * seg + k for k in range(seg)))
    o = add(name, v, f, m, smooth=True, loc=loc, rot=rot, scale=scale, parent=parent)
    if sub:
        subsurf(o, sub)
    md = o.modifiers.new('es', 'EDGE_SPLIT')
    md.split_angle = math.radians(50)
    return o


def cyl(name, r, h, loc=(0, 0, 0), m=None, seg=40, rot=(0, 0, 0), bv=.005, r2=None, parent=None):
    r2 = r if r2 is None else r2
    b = min(bv, h * .4, r * .5)
    return lathe(name, [(max(r - b, 1e-4), 0), (r, b), (r2, h - b), (max(r2 - b, 1e-4), h)], loc, m, seg, rot, parent=parent)


def sphere(name, r, loc=(0, 0, 0), m=None, scale=(1, 1, 1), rot=(0, 0, 0), seg=32, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, rot, scale
    if m:
        me.materials.append(m)
    if parent:
        o.parent = parent
    return smooth(o)


def tube(name, pts, r=.02, m=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), res=6, radii=None, cyclic=False, flat=None):
    """A round (or flattened) tube along points."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    cu.resolution_u = 10
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
        bp.radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    if m:
        cu.materials.append(m)
    if parent:
        o.parent = parent
    return o


FONTS = {}


def text(name, s, size, loc=(0, 0, 0), m=None, rot=(pi / 2, 0, 0), depth=.004, font=None, align='CENTER', parent=None, sp=1, line=1):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = s
    cu.size = size
    cu.extrude = depth
    cu.align_x = align
    cu.align_y = 'CENTER'
    cu.space_character = sp
    cu.space_line = line
    if font:
        if font not in FONTS or FONTS[font] not in list(bpy.data.fonts):
            FONTS[font] = bpy.data.fonts.load(font)
        cu.font = FONTS[font]
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    if m:
        cu.materials.append(m)
    if parent:
        o.parent = parent
    return o


def grid(name, nx, ny, fn, m=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), sub=0, solid=0):
    """Surface from fn(u, v) -> point, u and v in 0..1."""
    v = [fn(i / (nx - 1), j / (ny - 1)) for j in range(ny) for i in range(nx)]
    f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    o = add(name, v, f, m, smooth=True, parent=parent, loc=loc, rot=rot)
    uv = o.data.uv_layers.new()
    for p in o.data.polygons:
        for li in p.loop_indices:
            vi = o.data.loops[li].vertex_index
            uv.data[li].uv = ((vi % nx) / (nx - 1), (vi // nx) / (ny - 1))
    if solid:
        md = o.modifiers.new('so', 'SOLIDIFY')
        md.thickness = solid
        md.offset = 0
    if sub:
        subsurf(o, sub)
    return o


def join(objs, name='j'):
    """Join meshes after applying their modifiers."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    bm = bmesh.new()
    mats = []
    for o in objs:
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        me.transform(o.matrix_world)
        idx = {}
        for i, mm in enumerate(me.materials):
            if mm not in mats:
                mats.append(mm)
            idx[i] = mats.index(mm)
        for p in me.polygons:
            p.material_index = idx.get(p.material_index, 0)
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for mm in mats:
        me.materials.append(mm)
    r = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(r)
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
    return r


def inst(o, loc, rot=(0, 0, 0), scale=1, parent=None):
    c = o.copy()
    bpy.context.collection.objects.link(c)
    c.location, c.rotation_euler = loc, rot
    c.scale = (scale,) * 3 if not isinstance(scale, tuple) else scale
    if parent:
        c.parent = parent
    return c


# ---------- light, camera, render ----------
def area(loc, target, size, power, color='#ffffff', size_y=None, spread=180, vis=False):
    l = bpy.data.lights.new('area', 'AREA')
    l.energy = power
    l.color = srgb(color)[:3]
    l.size = size
    l.spread = math.radians(spread)
    if size_y:
        l.shape = 'RECTANGLE'
        l.size_y = size_y
    o = bpy.data.objects.new('area', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = vis
    o.visible_glossy = vis or True
    return o


def point(loc, power, color='#ffb060', r=.05, vis=False):
    l = bpy.data.lights.new('pt', 'POINT')
    l.energy = power
    l.color = srgb(color)[:3]
    l.shadow_soft_size = r
    o = bpy.data.objects.new('pt', l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.visible_camera = vis
    return o


def sun(direction, power, color='#ffffff', angle=5):
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy = power
    l.color = srgb(color)[:3]
    l.angle = math.radians(angle)
    o = bpy.data.objects.new('sun', l)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return o


def world(stops, strength=1):
    """Sky: vertical gradient; stops = [(height -1..1, colour)]."""
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    n = w.node_tree.nodes
    L = w.node_tree.links.new
    bg = n.get('Background')
    tc = n.new('ShaderNodeTexCoord')
    sx = n.new('ShaderNodeSeparateXYZ')
    L(tc.outputs['Generated'], sx.inputs[0])
    mr = n.new('ShaderNodeMapRange')
    mr.inputs[1].default_value = -1
    mr.inputs[2].default_value = 1
    L(sx.outputs['Z'], mr.inputs[0])
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.interpolation = 'EASE'
    el = r.color_ramp.elements
    while len(el) < len(stops):
        el.new(.5)
    for e, (h, c) in zip(el, stops):
        e.position = (h + 1) / 2
        e.color = srgb(c)
    L(mr.outputs[0], r.inputs['Fac'])
    L(r.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    return w


def camera(loc, target, lens=50, focus=None, fstop=2.8, shift=(0, 0)):
    c = bpy.data.cameras.new('cam')
    o = bpy.data.objects.new('cam', c)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    c.lens = lens
    c.shift_x, c.shift_y = shift
    if focus is not None:
        c.dof.use_dof = True
        c.dof.focus_distance = (Vector(focus) - Vector(loc)).length if not isinstance(focus, (int, float)) else focus
        c.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o
    return o


def setup(w, h, spp=64, exposure=0, look='AgX - Medium High Contrast', bounces=6, clamp=6):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    s.cycles.samples = spp
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .02
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = bounces
    s.cycles.diffuse_bounces = 4
    s.cycles.transparent_max_bounces = 12
    s.cycles.sample_clamp_indirect = clamp
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = look
    except TypeError:
        print([i.identifier for i in s.view_settings.bl_rna.properties['look'].enum_items])
    s.view_settings.exposure = exposure
    s.render.threads_mode = 'AUTO'
    return s


def render(path, exr=False, alpha=False):
    s = bpy.context.scene
    s.render.film_transparent = alpha
    i = s.render.image_settings
    i.file_format = 'OPEN_EXR' if exr else 'PNG'
    i.color_mode = 'RGBA' if alpha else 'RGB'
    i.color_depth = '16' if exr else '8'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
