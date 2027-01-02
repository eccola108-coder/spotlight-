"""The flat, the street and the props of Mum's Birthday."""
import json, math, os, sys, time
import numpy as np
import bpy
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geo
from geo import empty, Geo, coll
from flat_params import *
import materials as M


# ------------------------------------------------------------------ scene
def new_scene(w=1600, h=1000, samples=64, threads=2):
    """clean file, Cycles CPU with denoiser, AgX look used for all pictures"""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 0; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .8
    s.render.threads_mode = 'FIXED'; s.render.threads = threads; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; s.render.use_persistent_data = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = 0.0; s.view_settings.gamma = 1.0
    wd = bpy.data.worlds.new('world'); s.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background'); bg.inputs[0].default_value = M.lin('#8d86b8'); bg.inputs[1].default_value = .2; return s


def camera(loc, target, lens=32, dof=None, fstop=4.0):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.clip_start = .02; c.clip_end = 300; o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); o.location = loc
    d = Vector(target) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = fstop
    return o


# ------------------------------------------------------------------ rooms and the cache
class Room:
    """root (Empty), anchors {name: Vector}, lights {name: light object}, parts {name: object}, name"""
    def __init__(s, name, root, anchors, parts): s.name = name; s.root = root; s.anchors = anchors; s.parts = parts; s.lights = {}; s.extra = []

    def at(s, name): return s.root.matrix_world @ s.anchors[name]

    def hide(s, *names, hide=True):
        for n in names:
            o = s.parts[n]
            for x in [o] + list(o.children_recursive): x.hide_render = hide; x.hide_viewport = hide


def bake_creases(objs, dist=.10, gain=1.25, samples=24):
    """ambient occlusion with Cycles into a point layer 'crease' (0 open .. 1 deep)"""
    s = bpy.context.scene; seen = set(); sel = []
    for o in objs:
        if o.type != 'MESH' or not o.get('ao') or o.data.name in seen: continue
        seen.add(o.data.name); me = o.data
        if 'bk' not in me.color_attributes: me.color_attributes.new('bk', 'FLOAT_COLOR', 'POINT')
        me.color_attributes.active_color = me.color_attributes['bk']; sel.append(o)
    if not sel: return
    if s.world is None: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = dist; sm = s.cycles.samples; s.cycles.samples = samples
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in sel: o.select_set(True)
    bpy.context.view_layer.objects.active = sel[0]; s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO'); s.cycles.samples = sm
    for o in sel:
        me = o.data; n = len(me.vertices); a = np.empty(n * 4, np.float32); me.color_attributes['bk'].data.foreach_get('color', a); k = np.clip((1 - a.reshape(-1, 4)[:, 0]) * gain - .08, 0, 1)
        e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)          # one smoothing step against bake noise
        sm_ = k.copy(); cnt = np.ones(n); np.add.at(sm_, e[:, 0], k[e[:, 1]]); np.add.at(sm_, e[:, 1], k[e[:, 0]]); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1); k = (sm_ / cnt).astype(np.float32)
        me.color_attributes.remove(me.color_attributes['bk']); at = me.attributes.new('crease', 'FLOAT', 'POINT'); at.data.foreach_set('value', k)


def _finish(name, root, anchors, parts, info=None):
    """tag parts and keep anchors with the root, so that they survive the cache"""
    for k, o in parts.items(): o['part'] = k
    root['anchors'] = json.dumps({k: [round(float(x), 5) for x in v] for k, v in anchors.items()}); root['info'] = json.dumps(info or {}); root['room'] = name


def _bake_part(name, builder, creases=os.environ.get('CREASE', '1') == '1'):
    """build a collection in this (empty) file, bake creases, write cache/<name>.blend"""
    c = bpy.data.collections.new('A_' + name); bpy.context.scene.collection.children.link(c); geo.CURRENT['coll'] = c; t = time.time(); builder(); geo.CURRENT['coll'] = None; bpy.context.view_layer.update(); t1 = time.time(); creases and bake_creases(list(c.all_objects)); t2 = time.time()
    os.makedirs(CACHE, exist_ok=True); bpy.data.libraries.write(f'{CACHE}/{name}.blend', {c}, compress=False, fake_user=True)
    tri = sum(len(o.data.polygons) for o in c.all_objects if o.type == 'MESH'); print(f'[flat] {name}: built {t1 - t:.1f}s, creases {t2 - t1:.1f}s, {tri} faces, {os.path.getsize(f"{CACHE}/{name}.blend") / 1e6:.1f} MB', flush=True)


def _load(name):
    """append the cached collection into the current scene; returns Room"""
    p = f'{CACHE}/{name}.blend'
    if not os.path.exists(p):
        import subprocess; subprocess.run([sys.executable, os.path.abspath(__file__), 'build', name], check=True)
    with bpy.data.libraries.load(p, link=False) as (a, b): b.collections = ['A_' + name]
    c = b.collections[0]; bpy.context.scene.collection.children.link(c); objs = list(c.all_objects); root = next(o for o in objs if o.get('room'))
    parts = {o['part']: o for o in objs if o.get('part')}; r = Room(name, root, {k: Vector(v) for k, v in json.loads(root['anchors']).items()}, parts); r.info = json.loads(root['info']); r.coll = c; return r


# ------------------------------------------------------------------ builders (run once, in their own process)
def _b_living():
    import rooms; root = empty('living'); parts, win, ci = rooms.build(root); tx, ty = TABLE['loc']; z = TABLE['z']; x0, x1, z0, z1, yg = win['glass']; A = dict(
        table=(tx, ty, z + .002), window=((x0 + x1) / 2, yg, (z0 + z1) / 2), glass_bl=(x0, yg, z0), glass_br=(x1, yg, z0), glass_tl=(x0, yg, z1), glass_tr=(x1, yg, z1), sill=(WIN['cx'], RM_Y1 + .05, WIN['sill']),
        calendar=(CAL['cx'], ROOM['y1'] - .02, CAL['cz']), pendant=(tx, ty, PENDANT['z']), floor_lamp=(LAMP['loc'][0], LAMP['loc'][1], 1.40), sofa_seat=(SOFA['loc'][0] + .15, SOFA['loc'][1], SOFA['seat'] + .02),
        cupboard_top=((CUP['x0'] + CUP['x1']) / 2, 1.84, ci['top']), cupboard_worktop=(1.75, 1.78, ci['worktop']), behind_table=(tx, ty + 1.05, 0), left_of_table=(tx - 1.25, ty, 0), right_of_table=(tx + 1.25, ty, 0), front_left=(tx - 1.15, ty - .95, 0), front_right=(tx + 1.15, ty - .95, 0), front_centre=(tx, ty - 1.25, 0),
        at_window_1=(-1.45, 1.05, 0), at_window_2=(-.95, 1.15, 0), at_window_3=(-.50, 1.05, 0), at_window_4=(-.05, 1.15, 0), at_window_5=(.45, 1.05, 0), stool=(-1.75, .95, 0),
        hook_left_back=(-2.95, 1.95, 2.42), hook_right_back=(2.95, 1.95, 2.42), hook_left_front=(-2.97, -1.6, 2.42), hook_right_front=(2.97, -1.6, 2.42), hook_left_mid=(-2.97, .2, 2.42), hook_right_mid=(2.97, .2, 2.42), hook_pendant=(tx, ty, 2.52), hook_rod_left=(WIN['cx'] - 1.46, 1.86, 2.33), hook_rod_right=(WIN['cx'] + 1.46, 1.86, 2.33)); _finish('living', root, A, parts, win)


RM_Y1 = ROOM['y1']


def _b_street():
    import street as ST; root = empty('street'); parts = ST.build(root); g = STREET['ground']
    _finish('street', root, dict(sky_centre=(0, STREET['sky_r'], 32), firework_1=(-9, 95, 24), firework_2=(3, 100, 32), firework_3=(14, 92, 22), road=(3, 30, g)), parts)


def _b_decor():
    import party; root = empty('decor'); parts = party.decor(root); _finish('decor', root, {}, parts)


def _b_kitchen():
    import kitchen as K; root = empty('kitchen'); parts, a = K.build(root); (x, y), z = K.KT['loc'], K.KT['z']
    _finish('kitchen', root, dict(oven=a['oven'], table=(x, y, z), behind_table=(x, y + .74, 0), window=(K.KW['cx'], K.Y1 + K.KW['t'], 1.55), lamp=(-.10, -.20, 2.08)), parts)


def _prop(name, fn):
    def f(): root = empty(name); fn(root); _finish(name, root, {}, {})
    return f


def _p(mod, fn, **k): return lambda root: getattr(__import__(mod), fn)('x', root, (0, 0, 0), **k) if mod != 'party' else getattr(__import__(mod), fn)('x', parent=root, loc=(0, 0, 0), **k)


BUILD = dict(living=_b_living, kitchen=_b_kitchen, street=_b_street, decor=_b_decor, pie=_prop('pie', _p('food', 'pie', candles=0)), roast=_prop('roast', _p('food', 'roast')), bouquet=_prop('bouquet', _p('flowers', 'bouquet')), vase=_prop('vase', _p('flowers', 'vase')), rose=_prop('rose', _p('flowers', 'single')))


# ------------------------------------------------------------------ lights
def _light(room, name, typ, loc, energy, col, size=.1, size_y=None, target=None, spread=None, receivers=None):
    l = bpy.data.lights.new(f'{room.name}_{name}', typ); l.energy = energy; l.color = M.lin(col)[:3]; o = bpy.data.objects.new(l.name, l); room.coll.objects.link(o); o.parent = room.root; o.location = loc
    if typ == 'AREA':
        l.size = size
        if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
        if spread: l.spread = spread
    else: l.shadow_soft_size = size
    if target is not None: o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False; o.visible_glossy = typ != 'AREA' or name in ('window',); room.lights[name] = o; return o


WARM = '#ffcf9c'; WARM2 = '#ffe2c4'; COOL = '#b59ad4'


def _living_lights(r):
    px, py = PENDANT['loc']; lx, ly = LAMP['loc']; cx = WIN['cx']
    _light(r, 'pendant', 'POINT', (px, py, PENDANT['z'] + .06), 1, WARM, .13); _light(r, 'floor_lamp', 'POINT', (lx, ly, 1.42), 1, WARM, .11); _light(r, 'cupboard_lamp', 'POINT', r.parts['cupboard_lamp'].matrix_world.translation + Vector((0, 0, .26)), 1, WARM, .06)
    _light(r, 'window', 'AREA', (cx, ROOM['y1'] + ROOM['wall_t'] + .05, 1.36), 1, COOL, 2.3, 1.55, (cx + .2, 0, .9), 2.6); _light(r, 'key', 'AREA', (-1.9, -3.3, 2.45), 1, WARM2, 1.7, 1.2, (.25, .2, .95)); _light(r, 'fill', 'AREA', (2.3, -3.9, 1.7), 1, '#d9b3c4', 2.2, 1.8, (-.3, .6, 1.0)); _light(r, 'rim', 'AREA', (-1.2, 1.6, 2.5), 1, WARM2, 1.6, .3, (.4, -.9, .9), 1.9)


def _kitchen_lights(r):
    import kitchen as K; ox, oy, oz = r.anchors['oven']; cx = K.KW['cx']
    _light(r, 'pendant', 'POINT', (-.10, -.20, 2.02), 1, WARM, .06); _light(r, 'oven', 'AREA', (ox, oy + .20, oz + .085), 1, '#ff9a4e', .40, .26, (ox, oy + .20, oz)); _light(r, 'oven_out', 'AREA', (ox, oy - .03, oz), 1, '#ffa35a', .46, .20, (ox - .9, oy - 1.6, oz - .1))
    _light(r, 'window', 'AREA', (cx, K.Y1 + K.KW['t'] + .05, 1.6), 1, COOL, .85, .9, (cx + .3, 0, .9), 2.6); _light(r, 'key', 'AREA', (-1.5, -2.5, 2.35), 1, WARM2, 1.3, 1.0, (.1, .2, 1.05)); _light(r, 'fill', 'AREA', (1.7, -2.6, 1.6), 1, '#d9b3c4', 1.6, 1.4, (-.2, .4, 1.0)); _light(r, 'rim', 'AREA', (.5, 1.2, 2.5), 1, WARM2, 1.4, .25, (-.1, .1, 1.1), 1.9)


RIGS = dict(kitchen=dict(waiting=dict(pendant=0, oven=0, oven_out=0, window=60, key=8, fill=16, rim=0, world=('#a894b8', .42), lamps=0, exposure=.45), alive=dict(pendant=26, oven=7, oven_out=6, window=24, key=42, fill=12, rim=12, world=('#a58fae', .24), lamps=1, exposure=0)), living=dict(waiting=dict(pendant=0, floor_lamp=0, cupboard_lamp=0, window=150, key=5, fill=16, rim=0, world=('#a48fbd', .40), lamps=0, exposure=.45), alive=dict(pendant=62, floor_lamp=40, cupboard_lamp=7, window=60, key=62, fill=18, rim=10, world=('#9a8fb5', .22), lamps=1, exposure=0)))


def light_rig(room, state='alive', mix=None):
    """switch the lamps of a room: state 'waiting' or 'alive'; mix 0..1 goes smoothly from waiting to alive.  Sets lamp powers, the glow of the shades, world light and exposure; change single lamps afterwards through room.lights[name].data.energy"""
    rg = RIGS[room.name]; a, b = rg['waiting'], rg['alive']; k = mix if mix is not None else (1.0 if state == 'alive' else 0.0); lp = lambda x, y: x * (1 - k) + y * k; s = bpy.context.scene
    for n, o in room.lights.items():
        if n in a: o.data.energy = lp(a[n], b[n])
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree.nodes.get('power') and m.name.startswith('fl_shade'): m.node_tree.nodes['power'].outputs[0].default_value = lp(a['lamps'], b['lamps']) * 2.6 + .0
    bg = s.world.node_tree.nodes['Background']; ca, cb = M.lin(a['world'][0]), M.lin(b['world'][0]); bg.inputs[0].default_value = [lp(x, y) for x, y in zip(ca, cb)]; bg.inputs[1].default_value = lp(a['world'][1], b['world'][1]); s.view_settings.exposure = lp(a['exposure'], b['exposure'])


# ------------------------------------------------------------------ public API
def _node_power(mat, v):
    m = bpy.data.materials.get(mat)
    if m: m.node_tree.nodes['power'].outputs[0].default_value = v


def _gz(x, y):
    import street; return float(street.ground_z(x, y))


def build_street(time='dusk'):
    """the town outside; time 'dusk' (lilac evening) or 'night' (free dark sky for the fireworks)"""
    r = _load('street'); night = time == 'night'; r.time = time
    for k in ('dusk', 'night'): r.parts['sky_' + k].hide_render = k != time; r.parts['sky_' + k].hide_viewport = k != time
    o = _light(r, 'evening', 'SUN', (0, 0, 30), .5 if night else 3.4, '#7a82cc' if night else '#d3bfe2', 1.2, target=(3, 30, 4)); _light(r, 'glow', 'SUN', (0, 60, 30), .05 if night else 3.0, '#ffb58a', .5, target=(4, 20, 12))
    for i, (x, y) in enumerate(((-2.6, 25), (8.2, 28), (-1.0, 41.5), (9.2, 42.5))): _light(r, f'lantern_{i}', 'POINT', (x, y - .1, _gz(x, y) + 3.45), 260 if night else 160, '#ffb766', .25)
    for l in r.lights.values(): l.light_linking.receiver_collection = r.coll
    _node_power('fl_pane', 2.6 if night else 1.9); _node_power('fl_skymat_dusk', .95); _node_power('fl_skymat_night', .8); return r


def build_kitchen(time='dusk', street=True, state='alive'):
    r = _load('kitchen'); _kitchen_lights(r); light_rig(r, state); r.street = build_street(time) if street else None; return r


def build_living(decorated=False, time='dusk', street=True, state='alive'):
    r = _load('living'); _living_lights(r); light_rig(r, state); r.street = build_street(time) if street else None
    if decorated: d = _load('decor'); d.root.parent = r.root; r.parts.update(d.parts); r.decor = d
    return r


if __name__ == '__main__':
    if sys.argv[1] == 'build':
        for n in sys.argv[2:]: new_scene(64, 64); _bake_part(n, BUILD[n])
