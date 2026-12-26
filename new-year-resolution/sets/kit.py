"""Modelling kit for the rooms inside the cards (made for the New Year Countdown lesson, a little changed), on top of Blender's Python module (bpy).
Every surface = two colours mixed by one of six seamless detail maps (see textures.py), so the whole room is one draw call.
Blender axes: x right, y away from the viewer, z up."""
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix, Euler, noise as mn

R = random.Random(11)
TEX = os.environ.get('TEX', '.')
KINDS = {'wood': 0, 'knit': 1, 'felt': 2, 'clay': 3, 'wall': 4, 'card': 5}
MATS = []; _mc = {}; _par = [None]
ST = {'grp': 'S', 'w': 1.0, 'isl': None, 'cull': '', 'part': 0}      # current group: S = light map, V = light in the vertices, P = things that move, N = only for the light, not exported
PARTS = []                                        # pieces of the pop-up card: name, how it unfolds, its pivot

def lin(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4)*k for x in c)
def mix(a, b, t):
    p = [int(a.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)]; q = [int(b.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)]
    return '#%02x%02x%02x' % tuple(round(x+(y-x)*t) for x, y in zip(p, q))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); _mc.clear(); PARTS.clear(); _par[:] = [None]; R.seed(11)
    s = bpy.context.scene; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; return s

def M(a, b=None, kind='clay', scale=1.0, gloss=0.0, sheen=0.0, emit=0.0, col=None):
    """a, b: dark and light colour of the surface; scale: repeats of the map per metre"""
    b = b or mix(a, '#ffffff', .13); key = (a, b, kind, scale, gloss, sheen, emit)
    if key in _mc: return _mc[key]
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; p = N['Principled BSDF'].inputs
    k = KINDS[kind]; im = bpy.data.images.load(f'{TEX}/d{k//3}.png', check_existing=True); im.colorspace_settings.name = 'Non-Color'
    uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'd'; t = N.new('ShaderNodeTexImage'); t.image = im; L.new(uv.outputs[0], t.inputs[0])
    sp = N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0], sp.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    L.new(sp.outputs[k % 3], mx.inputs[0]); mx.inputs[6].default_value = (*lin(a), 1); mx.inputs[7].default_value = (*lin(b), 1); L.new(mx.outputs[2], p['Base Color'])
    p['Roughness'].default_value = .85-.6*gloss; p['Specular IOR Level'].default_value = .25+.3*gloss
    if emit: p['Emission Color'].default_value = (*lin(col or a), 1); p['Emission Strength'].default_value = emit
    m['i'] = len(MATS); MATS.append(dict(a=lin(a), b=lin(b), kind=k, scale=scale, gloss=gloss, sheen=sheen, emit=emit)); _mc[key] = m; return m

class using:
    def __init__(s, **k): s.k = k
    def __enter__(s): s.o = dict(ST); ST.update(s.k)
    def __exit__(s, *a): ST.clear(); ST.update(s.o)

def obj(me, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), sc=1, smooth=40, bevel=0, seg=2, uv=0, grain=-1):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = (sc,)*3 if not hasattr(sc, '__len__') else sc
    if mat: me.materials.append(mat)
    if len(me.polygons):
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        if smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(28); b.harden_normals = True
    if _par[-1]: o.parent = _par[-1]
    o['grp'] = ST['grp']; o['w'] = ST['w']; o['isl'] = ST['isl'] or ''; o['cull'] = ST['cull']; o['part'] = ST['part']; o['uv'] = uv; o['grain'] = grain; o['tint'] = 1.0
    return o

def part(name, how='up', at=(0, 0, 0), grp=None):
    """with part('sofa', at=(x, y, 0)): everything made inside is one piece of the pop-up. how: up = grows from the floor, wall = grows out of the wall, floor / back = the two pages, move = a thing that the page moves"""
    PARTS.append(dict(n=name, k=how, p=[round(at[0], 4), round(at[2], 4), round(-at[1], 4)])); k = dict(part=len(PARTS)-1)
    if how == 'move': k['grp'] = 'P'
    if grp: k['grp'] = grp
    return using(**k)

class G:
    def __init__(s, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
        e = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(e); e.location = loc
        e.rotation_euler = [math.radians(a) for a in rot]; e.scale = (sc,)*3 if not hasattr(sc, '__len__') else sc; e.parent = _par[-1]; s.e = e
    def __enter__(s): _par.append(s.e); return s.e
    def __exit__(s, *a): _par.pop()

def mesh(v, f, uvs=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], f); me.update()
    if uvs is not None: l = me.uv_layers.new(name='d'); l.data.foreach_set('uv', np.asarray(uvs, 'f4').ravel())
    return me
def _bm(fn):
    bm = bmesh.new(); fn(bm); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return me

def box(size, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.03, seg=2, grain=-1, taper=None):
    x, y, z = size; me = _bm(lambda b: (bmesh.ops.create_cube(b, size=1), bmesh.ops.scale(b, vec=(x, y, z), verts=b.verts)))
    if taper:
        for v in me.vertices:
            if v.co.z < 0: v.co.x *= taper; v.co.y *= taper
    return obj(me, mat, loc, rot, bevel=min(bevel, min(size)*.48), seg=seg, grain=grain)

def grid_surface(P, mat, cu=False, cv=False, su=1.0, sv=1.0, smooth=180, **k):
    """P[i][j] points; closed in u / v if asked; map coordinates = arc length"""
    P = [[Vector(p) for p in r] for r in P]; n, m = len(P), len(P[0]); v = [p for r in P for p in r]; f = []; uv = []
    ul = [0.0]; vl = [0.0]
    for i in range(1, n+1): a, b = P[(i-1) % n], P[i % n]; ul.append(ul[-1]+sum((a[j]-b[j]).length for j in range(m))/m)
    for j in range(1, m+1): vl.append(vl[-1]+sum((P[i][(j-1) % m]-P[i][j % m]).length for i in range(n))/n)
    for i in range(n if cu else n-1):
        for j in range(m if cv else m-1):
            i2, j2 = (i+1) % n, (j+1) % m; f.append((i*m+j, i2*m+j, i2*m+j2, i*m+j2)); uv += [(ul[i]*su, vl[j]*sv), (ul[i+1]*su, vl[j]*sv), (ul[i+1]*su, vl[j+1]*sv), (ul[i]*su, vl[j+1]*sv)]
    return obj(mesh(v, f, uv), mat, smooth=smooth, uv=1, **k)

def lathe(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=28, sc=1, smooth=50, wob=None, tile=None):
    rmax = max(r for r, z in prof); k = 2*math.pi*rmax; k = (round(k*tile)/tile if tile else k)
    L = [0.0]
    for a, b in zip(prof, prof[1:]): L.append(L[-1]+math.dist(a, b))
    v = []; f = []; uv = []; m = len(prof)
    for i in range(n):
        a = 2*math.pi*i/n
        for r, z in prof: q = wob(a, z) if wob else 1; v.append((r*q*math.cos(a), r*q*math.sin(a), z))
    for i in range(n):
        j = (i+1) % n
        for p in range(m-1):
            a, b, c, d = i*m+p, j*m+p, j*m+p+1, i*m+p+1; ua, ub = k*i/n, k*(i+1)/n
            if prof[p][0] < 1e-6: f.append((a, c, d)); uv += [((ua+ub)/2, L[p]), (ub, L[p+1]), (ua, L[p+1])]
            elif prof[p+1][0] < 1e-6: f.append((a, b, d)); uv += [(ua, L[p]), (ub, L[p]), ((ua+ub)/2, L[p+1])]
            else: f.append((a, b, c, d)); uv += [(ua, L[p]), (ub, L[p]), (ub, L[p+1]), (ua, L[p+1])]
    return obj(mesh(v, f, uv), mat, loc, rot, sc, smooth=smooth, uv=1)
def cyl(r, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, n=24, bevel=.02):
    r2 = r if r2 is None else r2; b = min(bevel, h*.45, r*.45, max(r2, .001)*.45)
    return lathe([(0, 0), (r-b, 0), (r-b*.3, b*.3), (r, b), (r2, h-b), (r2-b*.3, h-b*.3), (r2-b, h), (0, h)], mat, loc, rot, n, smooth=50)
def ball(r, mat, loc=(0, 0, 0), sc=1, n=20, rot=(0, 0, 0)):
    m = max(6, n//2); return lathe([(r*math.sin(math.pi*i/m)*(0 < i < m), -r*math.cos(math.pi*i/m)) for i in range(m+1)], mat, loc, rot, n, sc, smooth=180)
def torus(R1, r, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=40, m=10, sc=1, wob=0):
    P = [[((R1+r*(1+wob*math.sin(i*1.7))*math.cos(2*math.pi*j/m))*math.cos(2*math.pi*i/n), (R1+r*math.cos(2*math.pi*j/m))*math.sin(2*math.pi*i/n), r*math.sin(2*math.pi*j/m)) for j in range(m)] for i in range(n)]
    o = grid_surface(P, mat, True, True); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = (sc,)*3 if not hasattr(sc, '__len__') else sc; return o

def tube(pts, r, mat, m=8, rad=None, flat=1.0, smooth=180, caps=True):
    """round cord along points; rad(t) changes the thickness; flat < 1 makes a band"""
    pts = [Vector(p) for p in pts]; n = len(pts); T = [(pts[min(i+1, n-1)]-pts[max(i-1, 0)]).normalized() for i in range(n)]
    u = T[0].cross(Vector((0, 0, 1))); u = u if u.length > .05 else T[0].cross(Vector((0, 1, 0))); u.normalize(); P = []
    for i in range(n):
        u = (u-T[i]*u.dot(T[i])).normalized(); w = T[i].cross(u); q = r*(rad(i/(n-1)) if rad else 1)
        P.append([pts[i]+u*(q*math.cos(2*math.pi*j/m))+w*(q*flat*math.sin(2*math.pi*j/m)) for j in range(m)])
    if caps: P = [[pts[0]-T[0]*r*.35*(rad(0) if rad else 1)+(p-pts[0])*.45 for p in P[0]]]+P+[[pts[-1]+T[-1]*r*.35*(rad(1) if rad else 1)+(p-pts[-1])*.45 for p in P[-1]]]; P = [[sum(P[0], Vector())/m]*m]+P+[[sum(P[-1], Vector())/m]*m]
    return grid_surface(P, mat, False, True, smooth=smooth)

def soft(size, mat, loc=(0, 0, 0), rot=(0, 0, 0), k=4.0, puff=0.0, n=9, sag=0.0, wr=0.0, pipe=None, seed=0):
    """upholstered block: a cube blown up into a cushion. k: squareness, puff: belly, sag: dent on top, pipe: cord around the seam"""
    sx, sy, sz = [s/2 for s in size]; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True); L = bm.loops.layers.uv.new('d')
    for f in bm.faces:
        a = max(range(3), key=lambda i: abs(f.normal[i])); i, j = [(1, 2), (0, 2), (0, 1)][a]; s = (sx, sy, sz)
        for l in f.loops: l[L].uv = (l.vert.co[i]*s[i], l.vert.co[j]*s[j])
    for v in bm.verts:
        c = v.co.copy(); c = Vector([math.sin(q*math.pi/4)/math.sin(math.pi/4) for q in c]); q = (abs(c.x)**k+abs(c.y)**k+abs(c.z)**k)**(1/k); c /= q
        e = (1-min(1, abs(c.x))**2)*(1-min(1, abs(c.y))**2); fz = 1+puff*e
        p = Vector((c.x*sx*(1+puff*.35*(1-abs(c.y)**2)*(1-abs(c.z)**2)), c.y*sy*(1+puff*.35*(1-abs(c.x)**2)*(1-abs(c.z)**2)), c.z*sz*fz))
        if sag and c.z > 0: p.z -= sag*e*c.z
        if wr: p += Vector(mn.noise_vector(p*2.6+Vector((seed*7.3, 0, 0))))*wr
        v.co = p
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = obj(me, mat, loc, rot, smooth=180, uv=1)
    if pipe:
        N = 56; pts = []
        for i in range(N+1):
            a = 2*math.pi*i/N; c, s = math.cos(a), math.sin(a); q = (abs(c)**k+abs(s)**k)**(-1/k); pts.append((c*q*sx*(1+puff*.35), s*q*sy*(1+puff*.35), 0))
        t = tube(pts, .018, pipe, 6, caps=False); t.location = loc; t.rotation_euler = o.rotation_euler
    return o

def prism(poly, d, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.02, seg=2):
    n = len(poly); v = [(x, 0, z) for x, z in poly]+[(x, d, z) for x, z in poly]
    me = mesh(v, [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)])
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return obj(me, mat, loc, rot, bevel=bevel, seg=seg)
def star(r, mat, loc=(0, 0, 0), rot=(0, 0, 0), k=5, inner=.5, depth=.3):
    v = [(0, -depth*r, 0), (0, depth*r, 0)]; f = []; N = 2*k
    for i in range(N): a = math.pi/2+math.pi*i/k; q = r if i % 2 == 0 else r*inner; v.append((q*math.cos(a), 0, q*math.sin(a)))
    for i in range(N): a, b = 2+i, 2+(i+1) % N; f += [(0, a, b), (1, b, a)]
    return obj(mesh(v, f), mat, loc, rot, smooth=10, bevel=r*.09, seg=2)

def sag(a, b, d, n=24):
    a, b = Vector(a), Vector(b); return [a.lerp(b, i/n)-Vector((0, 0, d*4*(i/n)*(1-i/n))) for i in range(n+1)]
def at(pts, u):
    pts = [Vector(p) for p in pts]; L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1]+(b-a).length)
    d = u*L[-1]; k = 0
    while k < len(L)-2 and L[k+1] < d: k += 1
    return pts[k].lerp(pts[k+1], (d-L[k])/max(1e-6, L[k+1]-L[k])), (pts[k+1]-pts[k]).normalized()

# ---------- felt leaves: fir branches, garlands, wreaths ----------
class Leaves:
    def __init__(s): s.v = []; s.f = []; s.uv = []
    def add(s, p, d, up, L, w, th=.02, droop=.3, st=5, sd=6, tip=.75):
        """p root, d direction, up: upper side of the leaf"""
        p, d, up = Vector(p), Vector(d).normalized(), Vector(up); side = d.cross(up); side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0)); up = side.cross(d).normalized(); b = len(s.v)
        for i in range(st+1):
            t = i/st; c = p+d*(L*t)-up*0-Vector((0, 0, droop*L*t*t)); q = max(.03, math.sin(math.pi*min(1, .12+.88*t)**tip)); tg = (d-Vector((0, 0, 2*droop*t))).normalized(); uu = side.cross(tg).normalized()
            for j in range(sd): a = 2*math.pi*j/sd; s.v.append(c+side*(w*q*math.cos(a))+uu*(th*(.4+.6*q)*math.sin(a)))
        for i in range(st):
            for j in range(sd): k = (j+1) % sd; s.f.append((b+i*sd+j, b+i*sd+k, b+(i+1)*sd+k, b+(i+1)*sd+j)); s.uv += [(L*i/st, w*j/sd*3), (L*i/st, w*(j+1)/sd*3), (L*(i+1)/st, w*(j+1)/sd*3), (L*(i+1)/st, w*j/sd*3)]
        s.f.append(tuple(b+st*sd+j for j in range(sd))); s.uv += [(L, w*j/sd*3) for j in range(sd)]
    def done(s, mat): return obj(mesh(s.v, s.f, s.uv), mat, smooth=75, uv=1)
def garland(pts, r, mats, n=160, L=.13, w=.03):
    A = [Leaves() for _ in mats]
    for i in range(n):
        p, t = at(pts, (i+R.random())/n); a = i*2.399; u = t.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .05 else Vector((1, 0, 0)); q = t.cross(u); o = u*math.cos(a)+q*math.sin(a)
        R.choice(A).add(p+o*r*.2, o*.8+t*R.choice((-1, 1))*R.uniform(.5, 1.1), t.cross(o), L*R.uniform(.8, 1.25), w, .012, .12, 4, 5)
    return [a.done(m) for a, m in zip(A, mats) if a.v]

def snowcap(a, b, w, h, mat, over=.05, n=None, m=12, seed=0, drip=.09, up=(0, 0, 1)):
    """a puffy ridge of snow lying from a to b"""
    a, b = Vector(a), Vector(b); L = (b-a).length; n = n or max(8, int(L*7)); t = (b-a).normalized(); u = Vector(up); s = t.cross(u).normalized(); u = s.cross(t); P = []
    for i in range(n+1):
        x = i/n; e = min(1, min(x, 1-x)*L/max(.12, w*.45)); e = math.sqrt(max(0, 1-(1-e)**2)); nz = lambda k: mn.noise(Vector((x*L*1.7+seed*9.1, k*3.7, seed)))
        ww = (w/2+over*(1+.8*nz(1)))*(.55+.45*e); hh = h*(1+.38*nz(2))*(.08+.92*e); row = []
        for j in range(m+1):
            q = math.pi*j/m; c = math.cos(q); z = math.sin(q)**.62*hh; side = 1 if c > 0 else -1
            dr = -drip*max(0, .25+nz(3+side)*1.3)*(abs(c)**6)*e; row.append(a+t*(L*x+(over*(2*x-1)))+s*(c*ww)+u*(z+dr))
        P.append(row)
    return grid_surface(P, mat, smooth=180)

# ---------- small props ----------
def bow(mat, loc=(0, 0, 0), s=1.0, rot=(0, 0, 0)):
    with G(loc, rot, s) as g:
        for sg in (-1, 1):
            P = []
            for i in range(13):
                t = i/12; a = math.pi*(2*t-1); x = sg*(.02+.15*(1+math.cos(a))); z = .11*math.sin(a)*(1-.15*math.cos(a)); wd = .05+.045*(1+math.cos(a))/2; P.append([(x, -wd-.03, z*(1+.05)), (x, wd-.03, z)])
            o = grid_surface(P, mat, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .018; md.offset = 0
            P = [[(sg*(.015+.17*t+.02*math.sin(5*t))-.05*(1-t*.2), -.045-.02*math.sin(6*t), -.02-.34*t-.02*sg), (sg*(.015+.17*t+.02*math.sin(5*t))+.05*(1-t*.2), -.045-.02*math.sin(6*t+.6), -.02-.34*t+.03*sg*t)] for t in [i/8 for i in range(9)]]
            o = grid_surface(P, mat, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .016; md.offset = 0
        ball(.05, mat, (0, -.05, 0), (1, .8, 1.15), 12)
    return g
def gift(sz, m1, m2, loc, rz=0):
    x, y, z = sz
    with G(loc, (0, 0, rz)):
        box((x, y, z*.82), m1, (0, 0, z*.41), bevel=.02); box((x*1.07, y*1.07, z*.24), m1, (0, 0, z*.88), bevel=.025)
        with using(grp='V'):
            for a, b in ((x*.17, y*1.015), (x*1.015, y*.17)): box((a, b, z*.8), m2, (0, 0, z*.41), bevel=.006, seg=1)
            for a, b in ((x*.17, y*1.085), (x*1.085, y*.17)): box((a, b, z*.255), m2, (0, 0, z*.88), bevel=.008, seg=1)
            bow(m2, (0, .04, z*1.09), x*1.25); bow(m2, (0, .0, z*1.07), x*.95, (0, 0, 90))

# ---------- lights, preview ----------
def lamp(loc, k, col='#ffd9a8', r=.2):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = k; l.color = lin(col); l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.parent = _par[-1]; return o
def area(loc, target, size, k, col='#fff1e0'):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = k; l.color = lin(col); l.shape = 'RECTANGLE'; l.size, l.size_y = size
    o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def sun(d, k, col, ang=6):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = k; l.color = lin(col); l.angle = math.radians(ang); o = bpy.data.objects.new('s', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); return o
def world(col, k): b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (*lin(col), 1); b.inputs[1].default_value = k
def cycles(samples, threads=4):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = False; c.use_denoising = True
    c.max_bounces = 5; c.diffuse_bounces = 4; c.glossy_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3; s.render.threads_mode = 'FIXED'; s.render.threads = threads
def shot(path, target, yaw, pitch, dist, fov=26, res=(960, 640), samples=24):
    """camera like the page's: yaw to the right, pitch up"""
    s = bpy.context.scene; cycles(samples); c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); y, p = math.radians(yaw), math.radians(pitch); t = Vector(target)
    o.location = t+Vector((math.sin(y)*math.cos(p), -math.cos(y)*math.cos(p), math.sin(p)))*dist; o.rotation_euler = (t-o.location).to_track_quat('-Z', 'Y').to_euler(); c.angle = math.radians(fov); c.clip_end = 300
    s.camera = o; s.render.resolution_x, s.render.resolution_y = res; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------- everything -> flat arrays, ready for the graphics card ----------
def collect(grp, start=0):
    """joins all objects of a group. Returns dict of per-corner arrays"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); C = {k: [] for k in ('co', 'no', 'uv', 'mat', 'tint', 'fn', 'obj')}; info = [None]*start
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.get('grp') == grp and not o.hide_render]:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); T = len(me.loop_triangles)
        if not T: continue
        lt = np.empty(T*3, 'i4'); me.loop_triangles.foreach_get('loops', lt); vt = np.empty(T*3, 'i4'); me.loop_triangles.foreach_get('vertices', vt); mi = np.empty(T, 'i4'); me.loop_triangles.foreach_get('material_index', mi)
        co = np.empty(len(me.vertices)*3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); ln = np.empty(len(me.loops)*3, 'f4'); me.corner_normals.foreach_get('vector', ln); ln = ln.reshape(-1, 3)
        Mw = np.array(o.matrix_world, 'f4'); nm = np.linalg.inv(Mw[:3, :3]).T; flip = np.linalg.det(Mw[:3, :3]) < 0; p = co[vt]; tri = p.reshape(-1, 3, 3); fl = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
        if o['uv'] and me.uv_layers.get('d'): uv = np.empty(len(me.loops)*2, 'f4'); me.uv_layers['d'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[lt]
        else:                                                                 # box mapping, the grain follows the longest side
            sc = np.linalg.norm(Mw[:3, :3], axis=0); dim = (co.max(0)-co.min(0))*sc; g = o['grain'] if o['grain'] >= 0 else int(np.argmax(dim)); ax = np.abs(fl).argmax(1); uv = np.empty((T*3, 2), 'f4'); q = p*sc
            for a in range(3):
                r = [i for i in range(3) if i != a]; u, v = (r[0], r[1]) if g != r[1] else (r[1], r[0]); m3 = np.repeat(ax == a, 3); uv[m3, 0] = q[m3, u]; uv[m3, 1] = q[m3, v]
        slot = np.array([m['i'] for m in me.materials]); mid = slot[np.minimum(mi, len(slot)-1)]; sc_ = np.array([MATS[i]['scale'] for i in mid]); off = np.random.default_rng(len(info)).random(2) if o.get('uvoff', 1) else np.zeros(2)
        uv = uv*np.repeat(sc_, 3)[:, None]+off; wp = p@Mw[:3, :3].T+Mw[:3, 3]; wn = ln[lt]@nm.T; wn /= np.linalg.norm(wn, axis=1, keepdims=True)+1e-9; wf = fl@nm.T*(-1 if flip else 1); wf /= np.linalg.norm(wf, axis=1, keepdims=True)+1e-12
        q3 = wp.reshape(-1, 3, 3); q3 = q3-q3.mean((0, 1)); ar = np.linalg.norm(fl, axis=1).sum()/2; vol = np.einsum('ij,ij->i', q3[:, 0], np.cross(q3[:, 1], q3[:, 2])).sum()/6*(-1 if flip else 1); rel = vol/max(ar, 1e-9)**1.5
        if (wn@np.array(o['look'], 'f4')).mean() < 0 if o.get('look') else wn[:, 2].mean() < 0 if o.get('sheet') else rel < -2e-4 or (abs(rel) <= 2e-4 and (wn[:, 2].mean() < 0)): flip = not flip; wn = -wn; wf = -wf                # inside out: turn it, or it would stay black in the baked light
        keep = np.linalg.norm(fl, axis=1) > 1e-10
        for c in o['cull'].split(): s_ = 1 if c[0] == '+' else -1; keep &= wf['xyz'.index(c[1])*0+np.arange(T), 'xyz'.index(c[1])]*s_ < .8
        order = np.array([0, 2, 1]) if flip else np.array([0, 1, 2]); idx = (np.arange(T)[keep][:, None]*3+order).ravel()
        for k, x in (('co', wp[idx]), ('no', wn[idx]), ('uv', uv[idx]), ('mat', np.repeat(mid, 3)[idx]), ('tint', np.full(len(idx), o['tint'], 'f4')), ('fn', np.repeat(wf, 3, 0)[idx]), ('obj', np.full(len(idx), len(info), 'i4'))): C[k].append(x.astype('f4') if x.dtype.kind == 'f' else x)
        info.append((o['w'], o['isl'], o['part'])); e.to_mesh_clear()
    return ({k: np.concatenate(v) for k, v in C.items()} if info[start:] else None), info[start:]
