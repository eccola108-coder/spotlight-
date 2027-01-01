"""Wooden toy children for the deck "Add -ing": materials, mesh helpers, the jointed figure.

Every limb is placed by its end points (two-bone IK), so a scene only says
where the hands and feet are at a moment of time.
Character space: forward = -Y, up = +Z, the character's left = +X.
"""
import bpy, bmesh, math, random
from math import sin, cos, pi, radians as rad, sqrt
from mathutils import Vector as V, Matrix as M, Quaternion, Euler

TAU = 2 * pi


# ───────────────────────── scene ─────────────────────────
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    FONT.clear()


def hexlin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def setup(w=800, h=640, samples=24, scale=100, span=3.0, lens=75, target=(0, 0, .93), elev=13, az=0):
    dist = span * lens / 36
    cam_h = dist * sin(rad(elev))
    dist = dist * cos(rad(elev))
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = .06
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.denoising_quality = 'BALANCED'
    sc.cycles.denoising_prefilter = 'FAST'
    sc.cycles.max_bounces = 3
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 2
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.render.use_persistent_data = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = scale
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    try:
        sc.view_settings.look = 'None'
    except Exception:
        pass
    # camera
    cd = bpy.data.cameras.new('cam')
    cd.lens = lens
    cam = bpy.data.objects.new('cam', cd)
    t = V(target)
    cam.location = t + V((sin(az) * dist, -cos(az) * dist, cam_h))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    # light: a big warm softbox from the upper left, a cool fill, a rim from behind
    wld = bpy.data.worlds.new('w')
    sc.world = wld
    wld.use_nodes = True
    bg = wld.node_tree.nodes.get('Background') or wld.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (.93, .96, 1, 1)
    bg.inputs[1].default_value = .50
    area('key', (-3.6, -4.6, 5.6), (0, 0, .8), 2.6, 430, (1, .95, .87))
    area('fill', (4.8, -4.2, 2.6), (0, 0, .9), 4.0, 90, (.88, .94, 1))
    rim = area('rim', (2.6, 4.4, 4.2), (0, 0, 1.1), 2.2, 260, (1, .96, .9))
    rim.data.use_shadow = False
    # the floor only catches the shadow
    bpy.ops.mesh.primitive_plane_add(size=40)
    fl = bpy.context.object
    fl.name = 'floor'
    fl.is_shadow_catcher = True
    fl.visible_glossy = False
    fl.data.materials.append(paint('#cfc4b8', rough=.9, coat=0))
    return sc


def area(name, loc, to, size, power, col):
    l = bpy.data.lights.new(name, 'AREA')
    l.shape = 'DISK'
    l.size = size
    l.energy = power
    l.color = col
    o = bpy.data.objects.new(name, l)
    o.location = loc
    o.rotation_euler = (V(to) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


# ───────────────────────── materials ─────────────────────────
MATS = {}


def _principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    return m, m.node_tree, b


def paint(hexc, rough=.34, coat=.45, bump=.0, emit=0):
    """Satin paint on wood."""
    k = ('paint', hexc, rough, coat, emit)
    if k in MATS:
        return MATS[k]
    m, t, b = _principled('paint' + hexc)
    c = hexlin(hexc)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    if emit:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = emit
    m['lum'] = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
    MATS[k] = m
    return m


def wood(a='#edc797', b='#cf9a63', scale=1.0, rough=.42, cheeks=False):
    if cheeks:                      # the face: hardly any grain
        a, b, scale = '#f0cda1', '#e4b985', .8
    k = ('wood', a, b, scale, cheeks)
    if k in MATS:
        return MATS[k]
    m, t, p = _principled('wood')
    N, L = t.nodes, t.links
    co = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (7 * scale, 7 * scale, 1.1 * scale)
    L.new(co.outputs['Object'], mp.inputs[0])
    n1 = N.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 2.2
    n1.inputs['Detail'].default_value = 5
    n1.inputs['Distortion'].default_value = .6
    L.new(mp.outputs[0], n1.inputs['Vector'])
    wv = N.new('ShaderNodeTexWave')
    wv.wave_type = 'RINGS'
    wv.rings_direction = 'Y'
    wv.inputs['Scale'].default_value = .55
    wv.inputs['Distortion'].default_value = 5
    wv.inputs['Detail'].default_value = 3
    L.new(mp.outputs[0], wv.inputs['Vector'])
    mx = N.new('ShaderNodeMath')
    mx.operation = 'MULTIPLY_ADD'
    mx.inputs[1].default_value = .45
    L.new(wv.outputs['Fac'] if 'Fac' in wv.outputs else wv.outputs[1], mx.inputs[0])
    ml = N.new('ShaderNodeMath')
    ml.operation = 'MULTIPLY'
    ml.inputs[1].default_value = .6
    L.new(n1.outputs[0], ml.inputs[0])
    L.new(ml.outputs[0], mx.inputs[2])
    cr = N.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = .22
    cr.color_ramp.elements[1].position = .80
    cr.color_ramp.elements[0].color = (*hexlin(a), 1)
    cr.color_ramp.elements[1].color = (*hexlin(b), 1)
    L.new(mx.outputs[0], cr.inputs[0])
    col = cr.outputs[0]
    if cheeks:
        at = N.new('ShaderNodeAttribute')
        at.attribute_name = 'cheek'
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        L.new(at.outputs['Fac'], mix.inputs[0])
        L.new(col, mix.inputs[6])
        mix.inputs[7].default_value = (*hexlin('#ea7f6c'), 1)
        col = mix.outputs[2]
    L.new(col, p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    p.inputs['Coat Weight'].default_value = .25
    p.inputs['Coat Roughness'].default_value = .2
    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .05
    bp.inputs['Distance'].default_value = .02
    L.new(mx.outputs[0], bp.inputs['Height'])
    L.new(bp.outputs[0], p.inputs['Normal'])
    m['lum'] = .6
    m['wood'] = 1
    MATS[k] = m
    return m


def water(hexc='#58b3dd'):
    k = ('water', hexc)
    if k in MATS:
        return MATS[k]
    m, t, b = _principled('water')
    b.inputs['Base Color'].default_value = (*hexlin(hexc), 1)
    b.inputs['Roughness'].default_value = .06
    b.inputs['Transmission Weight'].default_value = .55
    b.inputs['IOR'].default_value = 1.33
    b.inputs['Coat Weight'].default_value = .6
    m['lum'] = .5
    MATS[k] = m
    return m


def to_raw_wood():
    """All paint off: every material becomes bare wood, dark paint a darker wood."""
    tones = [(.05, '#a87a4f', '#86593a'), (.16, '#c4976a', '#a5744a'), (.36, '#d9b083', '#bd8a5a'), (9, '#efd2a8', '#d9ac77')]
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVE', 'FONT') or o.name == 'floor':
            continue
        if o.get('fx'):
            o.hide_render = True
        for s in o.material_slots:
            m = s.material
            if not m:
                continue
            if o.get('keepdark'):
                s.material = paint('#5b3a24', rough=.5, coat=.1)
                continue
            if m.get('wood'):
                s.material = wood('#edcb9c', '#d3a26c')
                continue
            for lim, a, b in tones:
                if m.get('lum', .5) < lim:
                    s.material = wood(a, b)
                    break


# ───────────────────────── meshes ─────────────────────────
def link(o, mat=None, smooth=True):
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def from_bm(bm, name, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    return link(bpy.data.objects.new(name, me), mat, smooth)


def lathe(profile, mat, seg=48, sx=1, sy=1, name='lathe'):
    """profile: [(radius, z)] from bottom to top, smoothed with a spline."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((cos(TAU * i / seg) * r * sx, sin(TAU * i / seg) * r * sy, z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    for ring, flip in ((rings[0], True), (rings[-1], False)):
        if len(ring) > 1:
            bm.faces.new(ring[::-1] if flip else ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bm(bm, name, mat)


def smooth_profile(pts, n=8):
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
                             for a, b, c, d in zip(p0, p1, p2, p3)))
    out.append(pts[-1])
    return [(max(0, r), z) for r, z in out]


def capsule(r0, r1, length, mat, sy=1, name='capsule'):
    """Along +Z from 0 to length with round ends."""
    pr = [(sin(a) * r0, -cos(a) * r0) for a in [i * pi / 2 / 8 for i in range(9)]]
    pr += [(cos(a) * r1, length + sin(a) * r1) for a in [i * pi / 2 / 8 for i in range(9)]]
    pr[0] = (0, -r0)
    pr[-1] = (0, length + r1)
    return lathe(pr, mat, seg=32, sy=sy, name=name)


def ellipsoid(rx, ry, rz, mat, seg=48, name='ell'):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    bmesh.ops.scale(bm, vec=(rx, ry, rz), verts=bm.verts)
    return from_bm(bm, name, mat)


def rbox(sx, sy, sz, bev, mat, name='box', seg=5):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(bev, min(sx, sy, sz) * .499), segments=seg, profile=.5, affect='EDGES')
    o = from_bm(bm, name, mat)
    md = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    md.keep_sharp = False
    return o


def cyl(r, h, mat, bev=.02, seg=64, name='cyl', sy=1):
    """Standing on z=0."""
    b = min(bev, h / 2 * .98, r * .9)
    pr = [(0, 0)]
    pr += [(r - b + sin(a) * b, b - cos(a) * b) for a in [i * pi / 2 / 6 for i in range(7)]]
    pr += [(r - b + cos(a) * b, h - b + sin(a) * b) for a in [i * pi / 2 / 6 for i in range(7)]]
    pr += [(0, h)]
    return lathe(pr, mat, seg=seg, sy=sy, name=name)


def tube(pts, r, mat, cyclic=False, smooth=True, name='tube', radii=None):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 5
    cu.use_fill_caps = True
    cu.resolution_u = 10
    sp = cu.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        sp.bezier_points.add(len(pts) - 1)
        for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
            if radii:
                bp.radius = radii[i]
    else:
        sp.points.add(len(pts) - 1)
        for i, (sp_p, p) in enumerate(zip(sp.points, pts)):
            sp_p.co = (*p, 1)
            if radii:
                sp_p.radius = radii[i]
    sp.use_cyclic_u = cyclic
    return link(bpy.data.objects.new(name, cu), mat)


FONT = {}


def text3d(s, size, depth, mat, bevel=.01, path=None, align='CENTER', name='text'):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = s
    cu.size = size
    cu.extrude = depth / 2
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    cu.align_x = align
    if path:
        if path not in FONT or FONT[path].name not in bpy.data.fonts:
            FONT[path] = bpy.data.fonts.load(path)
        cu.font = FONT[path]
    return link(bpy.data.objects.new(name, cu), mat)


def merge(objs, mat, voxel=.012, smooth_it=10, name='merged'):
    """Union of overlapping shapes into one sculpted, smoothly joined body."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for o in objs:
        dg.update()
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me2 = me.copy()
        me2.transform(o.matrix_world)
        bm.from_mesh(me2)
        ev.to_mesh_clear()
        bpy.data.meshes.remove(me2)
    for o in objs:
        bpy.data.objects.remove(o)
    r = from_bm(bm, name, mat)
    md = r.modifiers.new('rm', 'REMESH')
    md.mode = 'VOXEL'
    md.voxel_size = voxel
    md.use_smooth_shade = True
    s = r.modifiers.new('sm', 'SMOOTH')
    s.factor = .5
    s.iterations = smooth_it
    bpy.context.view_layer.objects.active = r
    bpy.ops.object.select_all(action='DESELECT')
    r.select_set(True)
    for m in list(r.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    return r


def at(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.matrix_world = M.LocRotScale(V(loc), Euler(rot), V(scale))
    bpy.context.view_layer.update()
    return o


# ───────────────────────── math ─────────────────────────
def orient(a, b, ref=V((0, -1, 0))):
    """Matrix whose Z goes from a to b, whose -Y looks along ref."""
    z = (b - a).normalized()
    y = -(ref - z * ref.dot(z))
    if y.length < 1e-4:
        y = V((1, 0, 0))
    y.normalize()
    x = y.cross(z)
    m = M((x, y, z)).transposed().to_4x4()
    m.translation = a
    return m


def ik(a, c, l1, l2, pole):
    d = c - a
    L = max(1e-4, min(d.length, (l1 + l2) * .9995))
    u = d.normalized()
    c = a + u * L
    p = pole - u * pole.dot(u)
    if p.length < 1e-4:
        p = V((0, 0, 1)).cross(u)
    p.normalize()
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    h = sqrt(max(0, l1 * l1 - x * x))
    return a + u * x + p * h, c


def rz(a):
    return M.Rotation(a, 4, 'Z')


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


# ───────────────────────── the figure ─────────────────────────
HEAD_R = .345
ANK = .123            # the ankle above the sole
LOOK = {
    'boy': dict(hair='#5b3826', top='#e3a234', stripe='#f7ead2', bottom='#2f4478', shoe='#d9543f', sole='#f8f1e4'),
    'girl': dict(hair='#a84d25', top='#2c8f8c', stripe='#f7ead2', bottom='#d95f78', shoe='#f0b53f', sole='#f8f1e4'),
}


def surf(u, v, off=.0):
    """A point on the front of the face: u to the viewer's right, v up (units of the head radius)."""
    a, e = u, v
    d = V((sin(a) * cos(e), -cos(a) * cos(e), sin(e)))
    return V((d.x * (HEAD_R + off), d.y * (HEAD_R * .96 + off), d.z * (HEAD_R * .99 + off)))


class Figure:
    HIPZ, HX = .665, .105
    TH, SH = .275, .275
    WAIST, SHZ, SHX = .06, .405, .235
    UA, FA = .235, .215
    NECK, HC = .455, .36

    def __init__(s, kind='boy', eyes='open', mouth='smile', hat=None, **over):
        L = dict(LOOK[kind], **over)
        s.kind, s.parts = kind, {}
        P = s.parts
        w = wood()
        top, bot, st = paint(L['top']), paint(L['bottom']), paint(L['stripe'])
        # body
        P['pelvis'] = lathe(smooth_profile([(0, -.10), (.12, -.095), (.178, -.03), (.186, .04), (.176, .10), (.14, .12), (0, .12)]), bot, sy=.82)
        if kind == 'girl' and not L.get('trousers'):
            P['skirt'] = lathe(smooth_profile([(.262, -.15), (.268, -.135), (.232, -.03), (.190, .07), (.172, .115)]), bot, sy=.86)
            md = P['skirt'].modifiers.new('s', 'SOLIDIFY')
            md.thickness = .02
        P['chest'] = lathe(smooth_profile([(0, -.01), (.15, 0), (.181, .03), (.186, .12), (.196, .25), (.186, .35), (.135, .42), (.075, .45), (0, .452)]), top, sy=.80)
        for i, z in enumerate((.16, .235)):
            r = .1885 + .0045 * i
            P[f'stripe{i}'] = lathe([(r - .004, z - .022), (r + .0035, z - .019), (r + .0055, z), (r + .0035, z + .019), (r - .004, z + .022)], st, sy=.805)
        P['collar'] = lathe(smooth_profile([(.07, .425), (.092, .432), (.094, .455), (.07, .465)]), st, sy=.9)
        P['neck'] = capsule(.058, .058, .10, w)
        for side in 'LR':
            P['sh' + side] = ellipsoid(.082, .082, .082, top)
            P['ua' + side] = capsule(.072, .064, s.UA - .035, top)
            P['cuff' + side] = lathe([(.060, -.02), (.071, -.018), (.073, 0), (.071, .018), (.060, .02)], st, seg=32)
            P['el' + side] = ellipsoid(.055, .055, .055, w)
            P['fa' + side] = capsule(.050, .041, s.FA, w)
            P['ha' + side] = s._hand(w, side)
            P['hp' + side] = ellipsoid(.088, .088, .088, bot)
            leg = w if (kind == 'girl' and not L.get('trousers')) else bot
            P['th' + side] = capsule(.085, .072, s.TH - .04, leg)
            P['kn' + side] = ellipsoid(.067, .067, .067, w)
            P['si' + side] = capsule(.058, .047, s.SH, w)
            P['so' + side] = lathe([(.050, -.05), (.060, -.046), (.062, 0), (.060, .046), (.050, .05)], st, seg=32)
            sh = s._shoe(paint(L['shoe']), paint(L['sole']))
            P['fo' + side], P['sl' + side] = sh
        # head
        P['head'] = s._head()
        for side, sg in (('L', 1), ('R', -1)):
            e = ellipsoid(.05, .035, .065, w)
            e.data.transform(M.Translation((sg * (HEAD_R - .005), .015, -.03)))
            P['ear' + side] = e
        n = ellipsoid(.034, .034, .030, w)
        n.data.transform(M.Translation(surf(0, -.10, .012)))
        P['nose'] = n
        s._hair(L['hair'], hat)
        s.face(eyes, mouth)

    # — pieces —
    def _hand(s, mat, side):
        sg = 1 if side == 'L' else -1
        a = at(ellipsoid(.058, .040, .070, mat, seg=32), (0, 0, .045))
        b = at(ellipsoid(.021, .021, .044, mat, seg=24), (-sg * .030, -.040, .035), (rad(38), sg * rad(18), 0))
        return merge([a, b], mat, voxel=.008, smooth_it=5)

    def _shoe(s, mat, sole):
        a = at(ellipsoid(.078, .092, .078, mat, seg=32), (0, .012, -.030))
        b = at(ellipsoid(.082, .105, .060, mat, seg=32), (0, -.088, -.050))
        c = at(cyl(.064, .05, mat), (0, .005, 0))
        up = merge([a, b, c], mat, voxel=.010, smooth_it=8)
        bm = bmesh.new()
        bm.from_mesh(up.data)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, -.082), plane_no=(0, 0, -1), clear_outer=True)
        bm.to_mesh(up.data)
        bm.free()
        for p in up.data.polygons:
            p.use_smooth = True
        x = at(cyl(.080, .030, sole, bev=.012), (0, .012, -.108), (0, 0, 0), (1, 1.12, 1))
        y = at(cyl(.083, .030, sole, bev=.012), (0, -.088, -.108), (0, 0, 0), (1, 1.20, 1))
        so = merge([x, y], sole, voxel=.007, smooth_it=4)
        return up, so

    def _head(s):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=1)
        bmesh.ops.scale(bm, vec=(HEAD_R, HEAD_R * .96, HEAD_R * .99), verts=bm.verts)
        o = from_bm(bm, 'head', wood(cheeks=True))
        at_ = o.data.attributes.new('cheek', 'FLOAT', 'POINT')
        for i, v in enumerate(o.data.vertices):
            f = 0
            for sg in (-1, 1):
                d = (v.co - surf(sg * .60, -.20)).length
                f = max(f, 1 - ease((d - .025) / .06))
            at_.data[i].value = f * .62
        return o

    def _hair(s, col, hat):
        P, m = s.parts, paint(col, rough=.42, coat=.3)
        if hat == 'swim':
            c = paint('#d9543f')
            o = ellipsoid(HEAD_R * 1.045, HEAD_R * 1.01, HEAD_R * 1.04, c, seg=96)
            bm = bmesh.new()
            bm.from_mesh(o.data)
            n = V((0, .40, .92)).normalized()
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * .07, plane_no=-n, clear_outer=True)
            bm.to_mesh(o.data)
            bm.free()
            md = o.modifiers.new('s', 'SOLIDIFY')
            md.thickness = .014
            P['hair'] = o
            return
        R = HEAD_R
        cap = ellipsoid(R * 1.085, R * 1.07, R * 1.075, m, seg=64)
        cap.data.transform(M.Translation((0, .022, .022)))
        cut = ellipsoid(R * .98, R * .9, R * 1.02, m, seg=64)
        cut.data.transform(M.Translation((0, -R * .80, -R * .44)))
        low = rbox(2, 2, 1, .01, m)
        low.data.transform(M.Translation((0, 0, -.5 - R * (.42 if s.kind == 'boy' else .50))))
        for c in (cut, low):
            md = cap.modifiers.new('b', 'BOOLEAN')
            md.operation = 'DIFFERENCE'
            md.object = c
            md.solver = 'EXACT'
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(cap.evaluated_get(dg))
        for c in (cut, low, cap):
            bpy.data.objects.remove(c)
        base = link(bpy.data.objects.new('cap', me))
        locks = [base]

        def lock(a, b, r, flat=.55, twist=0):
            """A tapering strand on the surface from a to b (u, v)."""
            pts = []
            for i in range(9):
                t = i / 8
                p = surf(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + sin(t * pi) * (a[2] if len(a) > 2 else 0), .012 + .03 * sin(t * pi))
                e = ellipsoid(1, 1, 1, m, seg=16)
                k = r * (.35 + .75 * sin(pi * min(1, .18 + t * .78)) ** .8)
                e.data.transform(M.Diagonal((k, k * flat + .012, k, 1)))
                e.data.transform(M.Translation(p))
                locks.append(e)
        if s.kind == 'boy':
            lock((.62, .62, .1), (-.70, .48), .072)
            lock((.50, .80, .1), (-.62, .74), .085)
            lock((.66, .50, .04), (-.12, .44), .055)
            lock((.25, 1.05, .05), (-.52, 1.0), .095)
            q = ellipsoid(.06, .05, .09, m, seg=24)
            q.data.transform(M.Translation((-.02, -.06, R * 1.16)) @ M.Rotation(rad(-32), 4, 'Y'))
            locks.append(q)
            q = ellipsoid(.045, .045, .075, m, seg=24)
            q.data.transform(M.Translation((.06, .0, R * 1.14)) @ M.Rotation(rad(28), 4, 'Y'))
            locks.append(q)
        else:
            lock((.05, .86, .06), (-.78, .22), .080)
            lock((.0, .80, .06), (.78, .22), .080)
            lock((-.08, .78, .02), (-.46, .44), .062)
            lock((.06, .78, .02), (.44, .44), .062)
            lock((-.80, .30), (-1.02, -.34), .060)
            lock((.80, .30), (1.02, -.34), .060)
        P['hair'] = merge(locks, m, voxel=.0115, smooth_it=7)
        if s.kind == 'girl':
            # two bunches that swing
            for side, sg in (('L', 1), ('R', -1)):
                parts = []
                for i in range(8):
                    t = i / 7
                    e = ellipsoid(1, 1, 1, m, seg=20)
                    k = .088 * (1.05 * sin(pi * (.22 + .70 * t)) ** .7)
                    e.data.transform(M.Diagonal((k, k * .9, k, 1)))
                    e.data.transform(M.Translation((sg * (.03 + .10 * sin(t * 1.9)), 0, -.02 - .27 * t)))
                    parts.append(e)
                P['bunch' + side] = merge(parts, m, voxel=.0115, smooth_it=6)
                P['band' + side] = ellipsoid(.052, .060, .040, paint('#f0b53f'), seg=24)

    def face(s, eyes='open', mouth='smile', brows=None):
        """Replaces the painted face."""
        for k in [k for k in s.parts if k.startswith('f_')]:
            bpy.data.objects.remove(s.parts.pop(k))
        P = s.parts
        ink = paint('#2a1d1a', rough=.15, coat=.8)
        line = paint('#4a2c20', rough=.4)
        red = paint('#c8503f', rough=.4)
        EU, EV = .345, .045

        def arc(cx, cy, w, h, n=9, r=.0115, mat=line):
            pts = [surf(cx + w * (2 * i / (n - 1) - 1), cy + h * (1 - (2 * i / (n - 1) - 1) ** 2), .002) for i in range(n)]
            return tube(pts, r, mat, radii=[.55 + .45 * sin(pi * i / (n - 1)) for i in range(n)])

        for sg in (-1, 1):
            k = 'L' if sg > 0 else 'R'
            if eyes in ('open', 'sad', 'down'):
                e = ellipsoid(.036, .014, .050, ink, seg=32)
                p = surf(sg * EU, EV - (.03 if eyes == 'down' else 0), .002)
                e.data.transform(M.Translation(p) @ M.Rotation(sg * EU, 4, 'Z'))
                e['keepdark'] = 1
                P['f_eye' + k] = e
                g = ellipsoid(.0125, .006, .0145, paint('#ffffff', rough=.2, emit=.35), seg=16)
                p = surf(sg * EU - .042, EV + .055, .016)
                g.data.transform(M.Translation(p) @ M.Rotation(sg * EU, 4, 'Z'))
                P['f_gl' + k] = g
            elif eyes == 'closed':
                P['f_eye' + k] = arc(sg * EU, EV + .0, .125, -.075, r=.0125, mat=ink)
            elif eyes == 'happy':
                P['f_eye' + k] = arc(sg * EU, EV - .03, .125, .105, r=.0135, mat=ink)
            b = brows or ('sad' if eyes == 'sad' else 'up' if eyes == 'happy' else 'calm')
            tilt = {'sad': .07, 'calm': -.012, 'up': -.02, 'effort': -.06, 'keen': .03}[b]
            lift = {'sad': .30, 'calm': .285, 'up': .33, 'effort': .25, 'keen': .33}[b]
            n = 7
            pts = [surf(sg * (EU - .10 + .20 * i / (n - 1)), EV + lift + tilt * (1 - 2 * i / (n - 1)) + .03 * sin(pi * i / (n - 1)), .004) for i in range(n)]
            P['f_br' + k] = tube(pts, .0125, paint('#5b3826' if s.kind == 'boy' else '#8f3f1e'), radii=[.6, .9, 1, 1, .95, .8, .5])
        for k in ('f_eyeL', 'f_eyeR'):
            P[k]['keepdark'] = 1
        if mouth == 'smile':
            P['f_mo'] = arc(0, -.335, .19, -.085, r=.0115, mat=red)
        elif mouth == 'small':
            P['f_mo'] = arc(0, -.35, .085, -.03, r=.0115, mat=red)
        elif mouth == 'sad':
            P['f_mo'] = arc(0, -.43, .13, .075, r=.0115, mat=red)
        elif mouth in ('open', 'laugh', 'o'):
            W, H, top = {'open': (.19, .20, -.28), 'laugh': (.24, .30, -.25), 'o': (.075, .13, -.30)}[mouth]
            s._mouth(W, H, top, mouth == 'o')

    def _mouth(s, W, H, top, roundo):
        P = s.parts

        def patch(f, off, mat, nu=28, nv=14):
            bm = bmesh.new()
            g = [[bm.verts.new(surf(*f(i / nu * 2 - 1, j / nv), off)) for j in range(nv + 1)] for i in range(nu + 1)]
            for i in range(nu):
                for j in range(nv):
                    bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            return from_bm(bm, 'mouth', mat)

        def edge(u):
            """Upper and lower lip at u in -1..1."""
            k = sqrt(max(0, 1 - u * u))
            if roundo:
                return top - H / 2 + H / 2 * k, top - H / 2 - H / 2 * k
            return top + .035 * u * u, top - H * k ** .9 + .035 * u * u
        P['f_mo'] = patch(lambda u, v: (u * W, lerp(*edge(u), v)), .004, paint('#7c2424', rough=.5))
        if not roundo:
            P['f_tg'] = patch(lambda u, v: (u * W * .62, lerp(edge(u * .62)[1] + H * .36 * sqrt(max(0, 1 - u * u)) + .012, edge(u * .62)[1] + .012, v)), .0065, paint('#e5766f'))
            P['f_th'] = patch(lambda u, v: (u * W * .80, lerp(edge(u * .8)[0] - .004, edge(u * .8)[0] - min(.052, (edge(u * .8)[0] - edge(u * .8)[1]) * .7), v)), .007, paint('#fffaf0'))
        pts = [surf(u * W, edge(u)[0], .004) for u in [i / 10 - 1 for i in range(21)]]
        pts += [surf(u * W, edge(u)[1], .004) for u in [1 - i / 10 for i in range(1, 20)]]
        P['f_lip'] = tube(pts, .0075, paint('#c8503f'), cyclic=True, smooth=False)

    # — posing —
    def pose(s, root=M(), hip=(0, 0, 0), hiprot=(0, 0, 0), chest=(0, 0, 0), head=(0, 0, 0),
             hands=None, feet=None, elbow=None, knee=None, footpitch=(0, 0), footyaw=(0, 0), handrot=(0, 0),
             swing=(0, 0), space='root', palm=None, hide=()):
        """hip: offset of the pelvis; *rot: (pitch forward, roll, yaw) in radians.
        hands/feet: {'L': (x,y,z), 'R': …}; hands in chest space by default ('chest') or root space."""
        P = s.parts

        def rotm(r):
            return M.Rotation(r[2], 4, 'Z') @ M.Rotation(r[1], 4, 'Y') @ M.Rotation(r[0], 4, 'X')
        pel = root @ M.Translation(V((0, 0, s.HIPZ)) + V(hip)) @ rotm(hiprot)
        che = pel @ M.Translation((0, 0, s.WAIST)) @ rotm(chest)
        hd = che @ M.Translation((0, 0, s.NECK)) @ rotm(head) @ M.Translation((0, 0, s.HC))
        s.m = dict(pel=pel, che=che, hd=hd)
        P['pelvis'].matrix_world = pel
        if 'skirt' in P:
            P['skirt'].matrix_world = pel
        for k in ('chest', 'stripe0', 'stripe1', 'collar'):
            P[k].matrix_world = che
        P['neck'].matrix_world = che @ M.Translation((0, 0, .42))
        for k in P:
            if k in ('head', 'earL', 'earR', 'nose', 'hair') or k.startswith('f_') or k.startswith('h_'):
                P[k].matrix_world = hd
        R3 = root.to_3x3()
        for i, (side, sg) in enumerate((('L', 1), ('R', -1))):
            if 'bunch' + side in P:
                b = hd @ M.Translation((sg * .325, .07, -.02))
                P['band' + side].matrix_world = b
                # hangs down whatever the head does, plus a swing
                q = M.Translation(b.translation) @ rz(root.to_euler('XYZ').z) @ M.Rotation(swing[0], 4, 'X') @ M.Rotation(sg * -.12 + swing[1], 4, 'Y')
                P['bunch' + side].matrix_world = q
            a = che @ V((sg * s.SHX, 0, s.SHZ - s.WAIST))
            h = (hands or {}).get(side, (sg * .31, -.03, .0))
            hw = (che if space == 'chest' else root) @ V(h) if space != 'world' else V(h)
            pole = R3 @ V((elbow or {}).get(side, (sg * .5, .8, -.3)))
            el, hw = ik(a, hw, s.UA, s.FA, pole)
            fwd = R3 @ V((palm or {}).get(side, (-sg * .25, -1, 0)))
            P['sh' + side].matrix_world = orient(a, el, fwd)
            P['ua' + side].matrix_world = orient(a, el, fwd)
            P['cuff' + side].matrix_world = orient(a.lerp(el, .84), el, fwd)
            P['el' + side].matrix_world = M.Translation(el)
            P['fa' + side].matrix_world = orient(el, hw, fwd)
            hm = orient(hw, hw + (hw - el), fwd) @ M.Rotation(handrot[i], 4, 'X')
            P['ha' + side].matrix_world = hm
            s.m['hand' + side] = hm
            a = pel @ V((sg * s.HX, 0, -.02))
            f = (feet or {}).get(side, (sg * .115, 0, ANK))
            fw = root @ V(f) if space != 'world' else V(f)
            kp = R3 @ V((knee or {}).get(side, (sg * .12, -1, 0)))
            kn, fw = ik(a, fw, s.TH, s.SH, kp)
            P['hp' + side].matrix_world = M.Translation(a)
            P['th' + side].matrix_world = orient(a, kn, kp)
            P['kn' + side].matrix_world = M.Translation(kn)
            P['si' + side].matrix_world = orient(kn, fw, kp)
            P['so' + side].matrix_world = orient(fw.lerp(kn, .16), kn, kp)
            fm = M.Translation(fw) @ R3.to_4x4() @ rz(footyaw[i]) @ M.Rotation(footpitch[i], 4, 'X')
            P['fo' + side].matrix_world = fm
            P['sl' + side].matrix_world = fm
            s.m['foot' + side] = fm
        for k in hide:
            P[k].hide_render = True
