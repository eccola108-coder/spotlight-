"""Small modelling kit on top of Blender's Python module (bpy): shapes, materials, lights, camera, animation."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

R = random.Random(7)
ANIM = []          # callables f(t), t = 0..1
_parent = [None]
_mats = {}

def lin(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4)*k for x in c) + (1.0,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ANIM.clear(); _mats.clear(); _parent[:] = [None]; R.seed(7)
    s = bpy.context.scene
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s

def world(col, k):
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = lin(col); bg.inputs[1].default_value = k

# ---------- materials ----------
def M(col, rough=.6, kind='clay', metal=0, emit=0, bump=.15, scale=1.0, coat=0, sheen=0, sss=0, col2=None, trans=0, var=.06):
    key = (col, rough, kind, metal, emit, bump, scale, coat, sheen, sss, col2, trans, var)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(kind+col); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; b = N['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = lin(col); I['Roughness'].default_value = rough
    I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .15
    I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .4
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Scale'].default_value = .12
    if trans: I['Transmission Weight'].default_value = trans; I['IOR'].default_value = 1.45
    if emit:
        I['Emission Color'].default_value = lin(col); I['Emission Strength'].default_value = emit
    if kind in ('plain',): _mats[key] = m; return m
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
    n = N.new('ShaderNodeTexNoise'); L.new(mp.outputs[0], n.inputs['Vector'])
    st = {'clay': (3, 3, 3), 'wood': (9, 9, .7), 'woodx': (.7, 9, 9), 'woody': (9, .7, 9), 'paper': (14, 14, 14), 'felt': (26, 26, 26), 'snow': (5, 5, 5), 'plaster': (1.1, 1.1, 1.1), 'crust': (3.2, 3.2, 3.2)}[kind]
    mp.inputs['Scale'].default_value = [x*scale for x in st]
    n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 8 if kind != 'clay' else 4
    n.inputs['Roughness'].default_value = .62
    # colour variation
    r = N.new('ShaderNodeValToRGB'); L.new(n.outputs[0], r.inputs[0])
    c = lin(col); v = var*(2.6 if kind.startswith('wood') else 1.6 if kind == 'crust' else 1)
    a = lin(col2) if col2 else tuple(max(0, x*(1-3*v)) for x in c[:3])+(1,)
    r.color_ramp.elements[0].position = .32; r.color_ramp.elements[0].color = a
    r.color_ramp.elements[1].position = .68; r.color_ramp.elements[1].color = tuple(min(1, x*(1+1.2*v)) for x in c[:3])+(1,)
    L.new(r.outputs[0], I['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .06
    L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], I['Normal'])
    _mats[key] = m; return m

def E(col, k): # emissive, animatable
    m = bpy.data.materials.new('e'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value = lin(col, .5); b['Emission Color'].default_value = lin(col); b['Emission Strength'].default_value = k
    b['Roughness'].default_value = .4
    return m
def ek(m, k): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = k

def sky(lo, mid, hi, k=1.0, z0=0, z1=10, m1=.35):
    m = bpy.data.materials.new('sky'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    N.remove(N['Principled BSDF'])
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = z0; mr.inputs[2].default_value = z1; L.new(s.outputs[2], mr.inputs[0])
    r = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    e[0].color = lin(lo); e[1].color = lin(hi); x = e.new(m1); x.color = lin(mid)
    em = N.new('ShaderNodeEmission'); em.inputs[1].default_value = k; L.new(r.outputs[0], em.inputs[0])
    L.new(em.outputs[0], N['Material Output'].inputs[0]); return m

# ---------- objects ----------
def obj(me, mat=None, loc=(0,0,0), rot=(0,0,0), sc=1, smooth=35, bevel=0, seg=3):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    o.scale = (sc,)*3 if not hasattr(sc, '__len__') else sc
    if mat: me.materials.append(mat)
    if smooth and hasattr(me, 'polygons') and len(me.polygons):
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(smooth))
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    if _parent[-1]: o.parent = _parent[-1]
    return o

class G:
    """with G(loc,rot,scale) as g: everything inside is parented to an empty"""
    def __init__(s, loc=(0,0,0), rot=(0,0,0), sc=1):
        e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e)
        e.location = loc; e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (sc,)*3 if not hasattr(sc, '__len__') else sc
        if _parent[-1]: e.parent = _parent[-1]
        s.e = e
    def __enter__(s): _parent.append(s.e); return s.e
    def __exit__(s, *a): _parent.pop()

def mesh(v, f):
    me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.update(); return me

def _bm(fn):
    bm = bmesh.new(); fn(bm); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return me

def box(size, mat, loc=(0,0,0), rot=(0,0,0), bevel=.05, seg=3):
    x, y, z = size
    me = _bm(lambda b: (bmesh.ops.create_cube(b, size=1), bmesh.ops.scale(b, vec=(x, y, z), verts=b.verts)))
    return obj(me, mat, loc, rot, bevel=min(bevel, min(size)*.45), seg=seg)

def cyl(r1, h, mat, loc=(0,0,0), rot=(0,0,0), r2=None, n=40, bevel=.03):
    r2 = r1 if r2 is None else r2
    me = _bm(lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=max(r1, 1e-4), radius2=max(r2, 1e-4), depth=h))
    return obj(me, mat, loc, rot, bevel=bevel)

def ball(r, mat, loc=(0,0,0), sc=1, n=32, rot=(0,0,0)):
    me = _bm(lambda b: bmesh.ops.create_uvsphere(b, u_segments=n, v_segments=max(8, n//2), radius=r))
    return obj(me, mat, loc, rot, sc=sc, smooth=180)

def lathe(profile, mat, loc=(0,0,0), n=56, rot=(0,0,0), sc=1, pleat=0, amp=0, smooth=50):
    v = []; f = []; k = len(profile)
    for i in range(n):
        a = 2*math.pi*i/n; q = 1+amp*math.cos(a*pleat) if pleat else 1
        for r, z in profile: v.append((r*q*math.cos(a), r*q*math.sin(a), z))
    for i in range(n):
        j = (i+1) % n
        for p in range(k-1): f.append((i*k+p, j*k+p, j*k+p+1, i*k+p+1))
    me = mesh(v, f)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return obj(me, mat, loc, rot, sc=sc, smooth=smooth)

def torus(R1, r, mat, loc=(0,0,0), rot=(0,0,0), n=56, m=14, sc=1):
    pr = [(R1+r*math.cos(2*math.pi*i/m), r*math.sin(2*math.pi*i/m)) for i in range(m+1)]
    return lathe(pr, mat, loc, n, rot, sc, smooth=180)

def tube(pts, r, mat, res=6, cyclic=False, taper=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    s = c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = cyclic
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
        if taper: s.points[i].radius = taper(i/(len(pts)-1))
    s.use_smooth = True
    return obj(c, mat, smooth=0)

def ribbon(pts, w, mat, th=.012, up=(0,0,1)):
    v = []; f = []; u = Vector(up)*w/2
    for p in pts: p = Vector(p); v += [p-u, p+u]
    for i in range(len(pts)-1): f.append((2*i, 2*i+2, 2*i+3, 2*i+1))
    o = obj(mesh(v, f), mat, smooth=60); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = th; m.offset = 0; return o

def sag(a, b, d, n=40):
    a, b = Vector(a), Vector(b); return [a.lerp(b, i/n)-Vector((0, 0, d*4*(i/n)*(1-i/n))) for i in range(n+1)]

def star(r, mat, loc=(0,0,0), rot=(0,0,0), k=5, inner=.42, depth=.28, bevel=.01):
    v = [(0, -depth*r, 0), (0, depth*r, 0)]; f = []
    for i in range(2*k):
        a = math.pi/2+math.pi*i/k; q = r if i % 2 == 0 else r*inner; v.append((q*math.cos(a), 0, q*math.sin(a)))
    for i in range(2*k):
        a, b = 2+i, 2+(i+1) % (2*k); f += [(0, a, b), (1, b, a)]
    return obj(mesh(v, f), mat, loc, rot, smooth=0, bevel=bevel)

def prism(poly, d, mat, loc=(0,0,0), rot=(0,0,0), bevel=.03, smooth=35):
    """polygon in xz, extruded along y (from 0 to d)"""
    n = len(poly); v = [(x, 0, z) for x, z in poly]+[(x, d, z) for x, z in poly]
    f = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)]
    me = mesh(v, f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return obj(me, mat, loc, rot, smooth=smooth, bevel=bevel)

FONT = [None]
def text(s, size, mat, loc, rot=(90,0,0), ext=.03, bevel=.012):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = ext; c.bevel_depth = bevel; c.bevel_resolution = 2
    c.align_x = 'CENTER'; c.align_y = 'CENTER'
    if FONT[0]: c.font = bpy.data.fonts.load(FONT[0], check_existing=True)
    return obj(c, mat, loc, rot, smooth=0)

def cut(o, cutters):
    for c in cutters:
        m = o.modifiers.new('c', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
        c.hide_render = True; c.hide_viewport = False; c.display_type = 'WIRE'

# ---------- needles ----------
def needles(samples, mat, w=.018, mat2=None, frac2=0):
    """samples: list of (base, tip) vectors; builds thin two-sided blades"""
    v = []; f = []; mi = []
    for a, b in samples:
        a, b = Vector(a), Vector(b); d = b-a; s = d.cross(Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))))
        if s.length < 1e-6: continue
        s = s.normalized()*w; i = len(v); q = a+d*.55
        v += [a-s*.6, a+s*.6, q+s, b, q-s]; f.append((i, i+1, i+2, i+3, i+4)); mi.append(1 if mat2 and R.random() < frac2 else 0)
    me = mesh(v, f); o = obj(me, mat, smooth=0)
    if mat2: me.materials.append(mat2); me.polygons.foreach_set('material_index', mi)
    return o

def fir(h, r, mat, loc=(0,0,0), n=9000, tips=None, frac=.12, trunk=True, tiers=0, w=.016):
    """bottle-brush tree"""
    with G(loc) as g:
        if trunk:
            cyl(.09*r+.03, h*.12, M('#6d4c36', .8, 'wood'), (0, 0, h*.05)); cyl(.3*r, .1*r+.05, M('#8a6547', .6, 'woodx'), (0, 0, .03))
        S = []
        for i in range(n):
            u = R.random()**1.25; z = h*(.1+.9*u); rr = r*(1-u)**.9+.03
            if tiers: rr *= .72+.42*(1-((u*tiers) % 1))
            a = R.uniform(0, 6.2832); b0 = Vector((0, 0, z+rr*.12)); L_ = rr*R.uniform(.75, 1.05)
            tip = Vector((L_*math.cos(a), L_*math.sin(a), z-rr*.10+R.uniform(-.03, .05)*h*.4)); S.append((b0.lerp(tip, .25), tip))
        needles(S, mat, w, tips, frac)
    return g

def garland(pts, r, mat, n=2600, w=.014, tips=None, frac=.1):
    pts = [Vector(p) for p in pts]; seg = [0]
    for a, b in zip(pts, pts[1:]): seg.append(seg[-1]+(b-a).length)
    S = []
    for i in range(n):
        d = R.random()*seg[-1]; k = 0
        while k < len(seg)-2 and seg[k+1] < d: k += 1
        t = (d-seg[k])/max(1e-6, seg[k+1]-seg[k]); p = pts[k].lerp(pts[k+1], t); ax = (pts[k+1]-pts[k]).normalized()
        v = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))); v = (v-v.project(ax)).normalized()+ax*R.uniform(.2, .8)
        S.append((p, p+v.normalized()*r*R.uniform(.6, 1.1)))
    return needles(S, mat, w, tips, frac)

def at(pts, u):
    pts = [Vector(p) for p in pts]; seg = [0]
    for a, b in zip(pts, pts[1:]): seg.append(seg[-1]+(b-a).length)
    d = u*seg[-1]; k = 0
    while k < len(seg)-2 and seg[k+1] < d: k += 1
    return pts[k].lerp(pts[k+1], (d-seg[k])/max(1e-6, seg[k+1]-seg[k]))

# ---------- props ----------
GREEN = lambda: M('#4c6b50', .7, 'plain'); GREEN2 = lambda: M('#8aa58a', .7, 'plain')
def bow(mat, loc=(0,0,0), s=1.0, rot=(0,0,0)):
    with G(loc, rot, s) as g:
        for sg in (-1, 1):
            p = [(sg*(.02+.26*math.sin(math.pi*i/14)**.8*(1 if i < 8 else 1)*(i/14 if i < 7 else 1-abs(i-7)/14)*1.6), -.05-.06*math.sin(math.pi*i/14), .17*math.sin(2*math.pi*i/14)) for i in range(15)]
            ribbon(p, .13, mat, .02, up=(0, 1, 0))
            ribbon([(0, -.05, 0), (sg*.1, -.08, -.14), (sg*.2, -.06, -.32)], .1, mat, .02, up=(sg*.7, 0, .3))
        ball(.06, mat, (0, -.08, 0), sc=(1, .8, 1.1))
    return g

def gift(sz, m1, m2, loc=(0,0,0), rot=(0,0,0), lid=True):
    x, y, z = sz
    with G(loc, rot) as g:
        box((x, y, z*.8), m1, (0, 0, z*.4), bevel=.025)
        box((x*.18, y*1.012, z*.8), m2, (0, 0, z*.4), bevel=.01); box((x*1.012, y*.18, z*.8), m2, (0, 0, z*.4), bevel=.01)
        with G((0, 0, z*.8)) as l:
            box((x*1.08, y*1.08, z*.24), m1, (0, 0, z*.12), bevel=.03)
            box((x*.18, y*1.095, z*.245), m2, (0, 0, z*.122), bevel=.01); box((x*1.095, y*.18, z*.245), m2, (0, 0, z*.122), bevel=.01)
            bow(m2, (0, 0, z*.34), x*1.15)
    g['lid'] = l.name; return g, l

def flame(loc, s=1.0, k=18, light=20, col='#ffb45a'):
    with G(loc, (0, 0, 0), s) as g:
        m = E(col, k)
        lathe([(0, 0), (.055, .05), (.075, .13), (.05, .25), (.018, .36), (0, .42)], m, smooth=180, n=20)
    L_ = lamp((loc[0], loc[1]-.12, loc[2]+.25*s), light, '#ffb066', .12) if light else None
    return g, m, L_

def candle(loc, h, r=.13, mat=None, lit=True, holder=None, light=20):
    m = mat or M('#efe3cd', .5, 'clay', sss=.3, bump=.05)
    if holder:
        lathe([(0, 0), (r*2.6, 0), (r*2.8, .05), (r*2.5, .08), (r*1.2, .1), (r*1.15, .26), (0, .26)], holder, loc); loc = (loc[0], loc[1], loc[2]+.12)
    lathe([(0, 0), (r, 0), (r, h-.03), (r*.85, h), (r*.4, h-.03), (0, h-.04)], m, loc)
    cyl(.012, .1, M('#3a2f2a', .9, 'plain'), (loc[0], loc[1], loc[2]+h+.01), bevel=0)
    return flame((loc[0], loc[1], loc[2]+h+.02), 1.0, light=light) if lit else None

def lamp(loc, k, col='#ffd9a8', r=.2):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = k; l.color = lin(col)[:3]; l.shadow_soft_size = r
    o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    if _parent[-1]: o.parent = _parent[-1]
    return o
def area(loc, target, size, k, col='#fff1e0'):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = k; l.color = lin(col)[:3]; l.shape = 'RECTANGLE'; l.size, l.size_y = size
    o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

# ---------- animation helpers ----------
def ease(x): x = max(0, min(1, x)); return x*x*(3-2*x)
def back(x, s=1.9):
    x = max(0, min(1, x)); y = x-1; return 1+(s+1)*y**3+s*y*y
def hide(o, h):
    o.hide_render = h
    for c in o.children: hide(c, h)
def pop(o, t0, d=.18, drop=0):
    b = Vector(o.scale); l = Vector(o.location)
    def f(t):
        x = (t-t0)/d; k = back(x) if x > 0 else 0
        hide(o, k <= .002); o.scale = b*max(k, .002)
        if drop: o.location = l+Vector((0, 0, drop*(1-ease(x*1.3))))
    ANIM.append(f); return o
def glow(m, t0, d, k1, k0=0): ANIM.append(lambda t: ek(m, k0+(k1-k0)*ease((t-t0)/d)))
def dim(l, t0, d, k1, k0=0): ANIM.append(lambda t: setattr(l.data, 'energy', k0+(k1-k0)*ease((t-t0)/d)))
def pose(t):
    for f in ANIM: f(t)

# ---------- camera / render ----------
def camera(loc, view_w, dist, centre, res):
    """level camera; view_w units wide at distance dist, frame centre (x,z) reached with lens shift"""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s = bpy.context.scene; s.collection.objects.link(o)
    asp = res[0]/res[1]; big = view_w if asp >= 1 else view_w/asp
    c.sensor_width = 36; c.lens = 36*dist/big; o.location = loc; o.rotation_euler = (math.pi/2, 0, 0)
    c.shift_x = (centre[0]-loc[0])/big; c.shift_y = (centre[1]-loc[2])/big; c.clip_end = 500
    s.camera = o; s.render.resolution_x, s.render.resolution_y = res; return o

def setup(samples=64, exposure=0):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'
    c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: print('denoiser', e)
    c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 5; c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4; s.render.use_persistent_data = True
    try: s.view_settings.view_transform = 'AgX'
    except Exception as e: print('view', e)
    for look in ('AgX - Medium High Contrast', 'Medium High Contrast'):
        try: s.view_settings.look = look; break
        except Exception: pass
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'; s.render.threads_mode = 'FIXED'; s.render.threads = int(__import__('os').environ.get('THREADS', '4'))

def shoot(path):
    import os
    if os.path.exists(path) and os.environ.get('RESUME'): return
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
