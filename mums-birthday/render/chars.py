"""(documentation is written at the end)"""
import os, sys, pickle, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Matrix, Vector
import chars_params as CP, chars_mat as MT
from chars_sdf import F
from chars_face import Face, FaceParts, paint_eye, srgb
from chars_body import Body, FING
from chars_rig import Rig, POSES, HANDS, unit, euler

WORK = '/tmp/claude-0/s/460846622705/scratchpad/work/chars/'
LIB = WORK + 'chars.blend'


# ------------------------------------------------------------------------------ building
def _mesh(name, V, Q, uv=None, col=None, attrs=None):
    me = bpy.data.meshes.new(name); V = np.asarray(V, np.float32); Q = np.asarray(Q, np.int32)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    tri = Q[:, 0] == Q[:, 3]                       # triangles are stored as quads with a doubled corner
    lp = np.concatenate([Q[~tri].ravel(), Q[tri][:, :3].ravel()]); n4, n3 = (~tri).sum(), tri.sum()
    st = np.concatenate([np.arange(n4) * 4, n4 * 4 + np.arange(n3) * 3]).astype(np.int32)
    me.loops.add(len(lp)); me.loops.foreach_set('vertex_index', lp); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start', st)
    me.update(calc_edges=True)
    if uv is not None:
        u = np.concatenate([uv[~tri].reshape(-1, 2), uv[tri][:, :3].reshape(-1, 2)]) if uv.ndim == 3 else uv[lp]
        me.uv_layers.new(name='uv').data.foreach_set('uv', u.astype(np.float32).ravel())
    if col is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(V))].astype(np.float32).ravel())
    for k, v in (attrs or {}).items():
        v = np.asarray(v, np.float32); a = me.attributes.new(k, 'FLOAT_VECTOR' if v.ndim == 2 else 'FLOAT', 'POINT'); a.data.foreach_set('vector' if v.ndim == 2 else 'value', v.ravel())
    me.shade_smooth(); return me


def _groups(o, W, bones):
    q = np.round(W * 160).astype(int)
    for b in np.flatnonzero(q.max(0) > 0):
        g = o.vertex_groups.new(name=bones[b]); c = q[:, b]; idx = np.flatnonzero(c); idx = idx[np.argsort(c[idx], kind='stable')]
        lv, st = np.unique(c[idx], return_index=True)
        for l, part in zip(lv, np.split(idx, st[1:])): g.add(part.tolist(), l / 160, 'REPLACE')


def _armature(name, body, coll):
    a = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, a); coll.objects.link(o); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    for b in body.bones:
        e = a.edit_bones.new(b); j = Vector(body.j[b].tolist()); ch = [c for c in body.bones if body.par.get(c) == b]
        e.head = j; d = Vector(body.j[ch[0]].tolist()) - j if ch and b not in ('root', 'chest') else Vector((0, 0, .05)); e.tail = j + (d if d.length > .004 else Vector((0, 0, .03)))
    for b in body.bones:
        if b in body.par: a.edit_bones[b].parent = a.edit_bones[body.par[b]]
    bpy.ops.object.mode_set(mode='OBJECT'); a.display_type = 'STICK'; return o


def _materials(p, name):
    """one set per person for skin, hair and eyes; cloth is shared"""
    get = lambda n, f: bpy.data.materials.get(n) or f()
    fr = p['face'].get('freckles', 0)
    hc = p['hair']; br = p.get('brow', hc)
    return dict(skin=get('skin_' + name, lambda: MT.skin('skin_' + name, freckles=fr)), hair=get('hair_' + name, lambda: MT.hair('hair_' + name, *hc)),
                brow=get('brow_' + name, lambda: MT.hair('brow_' + name, *br, rough=.5)), lash=get('lash', lambda: MT.plain('lash', p.get('lash', '#24130e'), .42)),
                eye=get('eye_' + name, lambda: MT.eye('eye_' + name, paint_eye(p['eye'], p['face']['iris'], p['face']['pupil']))), glint=get('glint', MT.glint),
                teeth=get('teeth', lambda: MT.plain('teeth', '#fbf4ea', .22, Coat_Weight=.3)), tongue=get('tongue', lambda: MT.plain('tongue', '#c9585c', .35)),
                knit=get('knit', MT.knit), cord=get('cord', MT.cord), woven=get('woven', MT.woven), satin=get('satin', MT.satin_cloth), leather=get('leather', MT.leather), woven2=get('woven2', lambda: MT.woven('woven2', .3, .8, .0026, .8)), canvas=get('canvas', lambda: MT.woven('canvas', .2, .7, .0030, .5)),
                velvet=get('velvet', lambda: MT.velvet('velvet')), print=get('print', lambda: MT.printed('print')), crepe=get('crepe', lambda: MT.crepe('crepe')), lace=get('lace', lambda: MT.knit('lace', .0135, .0110)),
                tights=get('tights', lambda: MT.woven('tights', .6, .8, .0022, .3)), gold=get('gold', lambda: MT.metal('gold', '#e2b366')), pearl=get('pearl', MT.pearl), gem=get('gem', lambda: MT.plain('gem', '#7d2440', .08, Coat_Weight=1.0, Coat_Roughness=.03)))


FACE_BITS = ('eyeL', 'eyeR', 'glintL', 'glintR', 'lashL', 'lashR', 'browL', 'browR', 'teeth', 'tongue')


def _bit(fp, k, face):
    sd = -1 if k.endswith('R') else 1        # L = the character's left = +x
    if k[:-1] == 'eye': return fp.eyeball(sd, face.get('look', (0, 0)))
    if k[:-1] == 'glint': return fp.glints(sd, face)
    if k[:-1] == 'lash': return fp.lashes(sd, face)
    if k[:-1] == 'brow': return fp.brow(sd, face)
    return getattr(fp, k)(face)


def build_person(name, outfit, ao=True, grey=False):
    """makes the objects of one person in the open scene, returns the collection"""
    import chars_build as CB
    s = CB.Person(name, outfit).build(); key = f'{name}_{outfit}'; coll = bpy.data.collections.new(key); bpy.context.scene.collection.children.link(coll)
    arm = _armature(key, s.body, coll); mats = _materials(s.p, name); bones = s.body.bones; f0 = dict(mouth='smile'); objs = []
    gm = bpy.data.materials.get('grey') or MT.grey() if grey else None
    def put(nm, me, W, mat, corr=0):
        o = bpy.data.objects.new(f'{key}:{nm}', me); coll.objects.link(o); o.parent = arm; me.materials.append(gm if grey and mat != 'eye' and mat != 'glint' else mats[mat]); _groups(o, W, bones)
        m = o.modifiers.new('arm', 'ARMATURE'); m.object = arm; m.use_deform_preserve_volume = True
        if corr: c = o.modifiers.new('soft', 'CORRECTIVE_SMOOTH'); c.iterations = corr; c.factor = .5; c.smooth_type = 'LENGTH_WEIGHTED'; c.use_only_smooth = False
        objs.append(o); return o
    for q in s.parts:
        at = dict(q['attrs']); at.setdefault('ao', np.ones(len(q['V']), F)); V = q['V']
        if q['kind'] == 'face': V = s.h2w(s.face.deform(q['head_rest'], f0)); at['hr'] = q['head_rest']
        ob = put(q['name'], _mesh(f"{key}:{q['name']}", V, q['Q'], q['uv'], q['col'], at), q['W'], q['mat'], q['corr']); ob.hide_render = ob.hide_viewport = bool(q.get('hidden'))
    hw = lambda n: CB.one_bone(s.body, n, ('head', 1))
    for k in FACE_BITS:
        V, Q = _bit(s.fparts, k, f0); uv = s.fparts.eye_uv if k.startswith('eye') else (np.stack([V[:, 0] * 8, V[:, 2] * 8], 1) if k.startswith('brow') else None)
        put(k, _mesh(f'{key}:{k}', s.h2w(V), Q, uv, None, dict(ao=np.ones(len(V)), shade=np.full(len(V), .5), rest=s.h2w(V))), hw(len(V)), {'eye': 'eye', 'gli': 'glint', 'las': 'lash', 'bro': 'brow', 'tee': 'teeth', 'ton': 'tongue'}[k[:3]])
    if ao: bake_ao(objs)
    coll['person'] = name; coll['outfit'] = outfit; return coll


def bake_ao(objs, samples=24, dist=.16):
    """soft shadows between skin, hair and cloth in the rest pose, kept per vertex"""
    sc = bpy.context.scene; eng = sc.render.engine; sc.render.engine = 'CYCLES'; sp = sc.cycles.samples; sc.cycles.samples = samples
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dist
    sel = [o for o in objs if not o.hide_render and 'ao' in o.data.attributes and not o.name.split(':')[1].startswith(('eye', 'glint', 'lash', 'brow', 'teeth', 'tongue'))]
    hide = [o for o in objs if o.name.split(':')[1].startswith('glint')]
    for o in hide: o.hide_render = True
    for o in sel:
        a = o.data.color_attributes.new('aoc', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); o.select_set(False)
    for o in sel:
        me = o.data; n = len(me.vertices); c = np.empty(n * 4, np.float32); me.color_attributes['aoc'].data.foreach_get('color', c); v = c.reshape(-1, 4)[:, 0]
        # a little smoothing over the surface, then a curve: only the real creases go dark
        e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); dg = np.bincount(e.ravel(), minlength=n) + 1e-6
        for _ in range(3): v = .5 * v + .5 * (np.bincount(e[:, 0], v[e[:, 1]], n) + np.bincount(e[:, 1], v[e[:, 0]], n)) / dg
        me.attributes['ao'].data.foreach_set('value', np.clip((v - .12) / .62, 0, 1).astype(np.float32)); me.color_attributes.remove(me.color_attributes['aoc'])
    for o in hide: o.hide_render = False
    sc.render.engine = eng; sc.cycles.samples = sp


# ------------------------------------------------------------------------------ using
class Character:
    def __init__(s, name, outfit, coll, prefix=''):
        s.name, s.outfit, s.coll = name, outfit, coll; s.p = CP.PEOPLE[name]; s.body = _body(name); s.rig = Rig(s.body); s.face = _face(name); s.fp = FaceParts(s.face)
        key = f'{name}_{outfit}:'; s.arm = [o for o in coll.objects if o.type == 'ARMATURE'][0]; s.parts = {o.name.split(':')[1].split('.')[0]: o for o in coll.objects if o.type == 'MESH'}
        s.root = bpy.data.objects.new(prefix + name, None); s.root.empty_display_size = .1; coll.objects.link(s.root); s.arm.parent = s.root
        me = s.parts['head'].data; X = np.empty(len(me.vertices) * 3, np.float32); me.attributes['hr'].data.foreach_get('vector', X); s.X = X.reshape(-1, 3); s.mv = np.flatnonzero(s.X[:, 2] > -.56)
        s.rest = {b: np.array(s.arm.data.bones[b].matrix_local) for b in s.body.bones}; s.resti = {b: np.linalg.inv(m) for b, m in s.rest.items()}
        s.spec = {}; s.state = dict(mouth='smile', eyes='open'); s.hc = np.array(s.p['head_c']); s.H = s.p['H']
        for k, o in s.parts.items(): o.name = f'{prefix}{name}:{k}'
        for b in s.arm.pose.bones: b.rotation_mode = 'QUATERNION'

    # ---- body
    def set_pose(s, pose='stand', hands=None, **kw):
        """pose: a name, (name, {options}), or a dict {bone: degrees} laid over `base` (default 'stand')"""
        if isinstance(pose, str): spec = POSES[pose](s.rig, **kw)
        elif isinstance(pose, (tuple, list)): spec = POSES[pose[0]](s.rig, **{**pose[1], **kw})
        else:
            d = dict(pose); b = d.pop('base', 'stand'); spec = POSES[b](s.rig, **kw) if isinstance(b, str) else POSES[b[0]](s.rig, **b[1])
            for k in ('move', 'feet', 'knee'):
                if k in d: spec[k] = d.pop(k)
            for k in ('arms', 'hands'):
                if k in d: spec[k] = {**spec.get(k, {}), **d.pop(k)}
            spec['rot'] = {**spec.get('rot', {}), **d}
            for S in 'LR':                      # naming an arm bone switches that arm from reaching to plain angles
                if any(k.split('.')[0] in ('upperarm', 'forearm', 'clav') and ('.' not in k or k.endswith(S)) for k in d): spec.get('arms', {}).pop(S, None)
        if hands: spec['hands'] = {**spec.get('hands', {}), **hands}
        s.spec = spec; s.rig.apply(spec); s._push(); return s

    def set_hands(s, **h):
        """set_hands(L='hold', R=('hold', .7))"""
        s.spec.setdefault('hands', {}).update(h); s.rig.apply(s.spec); s._push(); return s

    def _push(s):
        D = s.rig.D; pb = s.arm.pose.bones
        for b in s.body.bones:
            p = s.body.par.get(b); m = s.resti[b] @ (np.linalg.inv(D[p]) if p else np.eye(4)) @ D[b] @ s.rest[b]; pb[b].matrix_basis = Matrix(m.tolist())

    def show(s, part, on=True):
        """show('mitts') puts grandma's oven mitts on (her hands hide)"""
        for k, o in s.parts.items():
            if k.startswith(part.rstrip('s')): o.hide_render = o.hide_viewport = not on
            if part == 'mitts' and k.startswith('hand'): o.hide_render = o.hide_viewport = on
        return s

    def _w(s): 
        r = s.root; return np.array(Matrix.LocRotScale(r.location, r.rotation_euler, r.scale)) if r.parent is None else np.array(r.matrix_world)

    def to_local(s, p): return (np.linalg.inv(s._w()) @ np.append(np.asarray(p, float), 1))[:3]
    def to_world(s, p): return (s._w() @ np.append(np.asarray(p, float), 1))[:3]

    def reach(s, side, world_point, pole=None, palm=None, fingers=None, wrist=False, hand=None):
        """brings the middle of the palm to a world point. pole: world direction the elbow points to; palm: world direction
        the palm faces; fingers: world direction of the fingers. Stays in force until the next set_pose"""
        Ri = np.linalg.inv(s._w()[:3, :3]); v = lambda q: None if q is None else tuple(Ri @ np.asarray(q, float))
        s.spec.setdefault('arms', {})[side] = dict(at=tuple(s.to_local(world_point)), pole=v(pole), palm=v(palm), fingers=v(fingers), wrist=wrist)
        if hand: s.spec.setdefault('hands', {})[side] = hand
        s.rig.apply(s.spec); s._push(); return s

    def hand_matrix(s, side):
        """world matrix in the palm: origin = where a held stick runs, Y = along the fingers, Z = out of the palm"""
        D = s._w() @ s.rig.D[f'hand.{side}']; f, n = D[:3, :3] @ s.rig.hf[side][:, 1], D[:3, :3] @ s.rig.hf[side][:, 2]; x = np.cross(f, n)
        o = (D @ np.append(s.rig.j[f'hand.{side}'] + s.rig.palm[side], 1))[:3]; m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, f, n, o; return Matrix(m.tolist())

    def bone_matrix(s, b): return Matrix((s._w() @ s.rig.D[b]).tolist())
    def bone_point(s, b): return Vector((s._w() @ np.append(s.rig.at(b), 1))[:3].tolist())
    def head_top(s): return Vector((s._w() @ s.rig.D['head'] @ np.append(s.hc + [0, .02, .55 * s.H], 1))[:3].tolist())
    def head_center(s): return Vector((s._w() @ s.rig.D['head'] @ np.append(s.hc, 1))[:3].tolist())
    def mouth(s): return Vector((s._w() @ s.rig.D['head'] @ np.append(s.hc + np.array([0, -.46, s.p['face']['mouth_z']]) * s.H, 1))[:3].tolist())

    def look_at(s, world_point, head=.5):
        """turns the head part of the way and the eyes the rest"""
        q = s.to_local(world_point); c = s.hc + s.rig.D['chest'][:3, 3] * 0; c = (s.rig.D['neck'] @ np.append(s.hc, 1))[:3]; v = q - c; yaw = np.degrees(np.arctan2(v[0], -v[1])); pit = np.degrees(np.arctan2(v[2], np.hypot(v[0], v[1])))
        n = s.spec.setdefault('rot', {}); o = n.get('head', (0, 0, 0)); n['head'] = (np.clip(-pit * head, -35, 35), o[1], np.clip(yaw * head, -55, 55)); s.rig.apply(s.spec); s._push()
        r = 1 - head; return s.set_face(look=(float(np.clip(yaw * r / 26, -1, 1)), float(np.clip(pit * r / 22, -1, 1))))

    # ---- face
    def set_face(s, face=None, **kw):
        """mouth 'smile' 'rest' 'open' 'sing' 'blow', mouth_open 0..1, eyes 'open' 'happy' 'closed', blink 0..1, look (x, y) -1..1
        (x > 0 = the character's left), brows (raise, inner raise) -1..1, squint 0..1, wide 0..1. Missing keys keep their value"""
        s.state.update(face or {}); s.state.update(kw); f = s.state
        if 'mouth' in {**(face or {}), **kw} and 'mouth_open' not in {**(face or {}), **kw}: f.pop('mouth_open', None)
        Y = s.X.copy(); Y[s.mv] = s.face.deform(s.X[s.mv], f); me = s.parts['head'].data; me.vertices.foreach_set('co', (Y * s.H + s.hc).astype(np.float32).ravel()); me.update()
        for k in FACE_BITS:
            V, _ = _bit(s.fp, k, f); me = s.parts[k].data; me.vertices.foreach_set('co', (V * s.H + s.hc).astype(np.float32).ravel()); me.update()
        return s


_B, _F = {}, {}
def _body(n):
    if n not in _B: _B[n] = Body(CP.PEOPLE[n])
    return _B[n]
def _face(n):
    k = repr(CP.PEOPLE[n]['face'])
    if k not in _F: _F[k] = Face(CP.PEOPLE[n]['face'])
    return _F[k]


def make_character(name, outfit='home', pose='stand', face=None, hands=None, loc=(0, 0, 0), rot_z=0., prefix='', lib=None, coll=None):
    if coll is None: coll = _append(f'{name}_{outfit}', lib or LIB)
    c = Character(name, outfit, coll, prefix); c.root.location = loc; c.root.rotation_euler = (0, 0, np.radians(rot_z)); c.set_face(face or {}); c.set_pose(pose, hands=hands); return c


def _append(key, path):
    have = {m.name for m in bpy.data.materials}
    with bpy.data.libraries.load(path, link=False) as (a, b):
        if key not in a.collections: raise KeyError(f'{key} is not in {path}: {list(a.collections)}')
        b.collections = [key]
    coll = b.collections[0]; bpy.context.scene.collection.children.link(coll)
    for o in coll.objects:                       # share materials between copies
        for sl in o.material_slots:
            base = sl.material.name.rsplit('.', 1)
            if len(base) == 2 and base[1].isdigit() and base[0] in have: sl.material = bpy.data.materials[base[0]]
    return coll


def build_library(path=LIB, only=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    for n in CP.OUTFITS:
        for o in CP.OUTFITS[n]:
            if only and (n, o) not in only and n not in only: continue
            t = time.time(); build_person(n, o); print('built', n, o, round(time.time() - t, 1), 's', flush=True)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)


load_library = lambda path=LIB: globals().__setitem__('LIB', path)
