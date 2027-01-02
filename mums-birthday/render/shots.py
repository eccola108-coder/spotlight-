"""The cover and the seven pictures of Mum's Birthday.
python shots.py SHOT test [width]                 one quick picture with everything in it
python shots.py SHOT layers [width] [samples]     bg / fg in waiting and alive light, depth, regions  -> out/raw/SHOT/
python shots.py SHOT loop [width] [samples] [a:b] frames of the moving people only (alive light)
Front layer (fg) = people and what stands near; back layer (bg) = the room.  The page turns the two layers by their depth."""
import math, os, sys, time
import numpy as np
import bpy
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import flat as FL, chars as CR, party, props as P, food, geo
from flat_params import *

OUT = os.environ.get('MUM_OUT', S + '/out/raw'); CH = S + '/work/chars/'
TAU = math.tau; TX, TY = TABLE['loc']; TZ = TABLE['z'] + .003; PARTY = ['#b4506a', '#d99a3d', '#3f7f83', '#f2dfc0', '#c8703a', '#a99bc4']


class Shot:
    def __init__(s): s.people = {}; s.fg = []; s.regions = {}; s.lit = []; s.n = 1; s.move = None; s.area = None; s.hide = []
    def who(s, key, outfit, pose, loc, rot=0., face=None, hands=None, **kw):
        c = CR.make_character(key, outfit, (pose, kw), dict(face or dict(mouth='smile')), hands, loc, rot, key + '_', CH + key + ('_' + outfit if os.path.exists(f'{CH}{key}_{outfit}.blend') else '') + '.blend'); c.pose0 = (pose, kw); c.hands0 = hands; s.people[key] = c; s.fg.append(c.root); _ease(c); return c
    def near(s, *objs): s.fg += list(objs); return objs[0]
    def region(s, k, *objs): s.regions.setdefault(k, []).extend(objs)
    def cam(s, loc, tgt, lens, dof=None, fstop=4.): s.camera = FL.camera(loc, tgt, lens, dof, fstop)
    def rig(s, room, **alive): s.room = room; s.over = alive


def _ease(c):
    """shawl and collar get a little room at the back, or the dress comes through them"""
    for k, d in (('shawl', .030), ('fringe', .030), ('collar', .014)):
        if k in c.parts:
            me = c.parts[k].data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); y = V[:, 1]; V[:, 1] += d * np.clip((y - .01) / .05, 0, 1); me.vertices.foreach_set('co', V.ravel()); me.update()


def kids(o): return [o] + list(o.children_recursive)
def light_state(s, state):
    FL.light_rig(s.room, state)
    if state == 'alive':
        for k, v in s.over.items():
            if k == 'exposure': bpy.context.scene.view_settings.exposure = v
            else: s.room.lights[k].data.energy = v
    for m in bpy.data.materials:
        if m.use_nodes and 'glow' in m.name and m.node_tree.nodes.get('power'):
            p = m.node_tree.nodes['power'].outputs[0]; m['p0'] = m.get('p0', p.default_value); p.default_value = m['p0'] if state == 'alive' else 0
    for o in s.lit:
        for x in kids(o): x.hide_render = state != 'alive'
def warm_point(s, loc, e, col='#ffb765', size=.05):
    l = bpy.data.lights.new('spot', 'POINT'); l.energy = e; l.color = FL.M.lin(col)[:3]; l.shadow_soft_size = size; o = bpy.data.objects.new('spot', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.visible_camera = False; s.lit.append(o); return o
def load(name, loc, r=(0, 0, 0), sc=1.):
    o = FL._load(name).root; o.location = loc; o.rotation_euler = r; o.scale = (sc,) * 3; return o
def drop(room, *names): room.hide(*[n for n in names if n in room.parts])
def phase(i, n): return i / n
def smile(c, **k): c.set_face(dict(mouth='smile'), **k)
WAIT = dict(mouth='smile')


def s1(s):
    r = FL.build_living(True); s.rig(r, pendant=48, key=58, fill=20); drop(r, 'chairs'); t = r.parts['table']; pie = load('pie', (TX, TY - .02, TZ), (0, 0, .3), 1.55); food.candle_ring(pie, 'pie', 7, .0625, .100); s.near(t, r.parts['table_party'], pie)
    s.lit += [o for o in kids(pie) if o.get('flame')]; warm_point(s, (TX, TY - .02, TZ + .24), 5)
    s.who('mum', 'party', 'lean_blow', (TX, .50, 0), 0, dict(mouth='smile', eyes='open', brows=(.3, .2)), lean=9.)
    s.who('grandma', 'party', 'clap', (TX - .66, .64, 0), 14, dict(mouth='smile'), phase=0.)
    s.who('girl', 'party', 'clap', (TX - 1.16, .16, 0), 36, dict(mouth='open', mouth_open=.5), phase=.3)
    s.who('twin_a', 'party', 'clap', (TX + .68, .46, 0), -16, dict(mouth='open', mouth_open=.5), phase=.15)
    s.who('twin_b', 'party', 'clap', (TX + 1.16, .14, 0), -36, dict(mouth='smile'), phase=.5)
    pc = (TX, TY, TZ + .12)
    for k in s.people: s.people[k].look_at(pc if k == 'mum' else s.people['mum'].head_center(), .45 if k == 'mum' else .35)
    s.cam((TX - .06, -3.34, 1.46), (TX - .04, .2, 1.17), 37)
    def move(i, n):
        for k, p0 in (('grandma', 0), ('girl', .3), ('twin_a', .15), ('twin_b', .55)): c = s.people[k]; c.set_pose('clap', phase=(i / n * 2 + p0) % 1); c.look_at(s.people['mum'].head_center(), .35)
        m = s.people['mum']; a = math.sin(i / n * TAU); m.set_pose('lean_blow', lean=9 + 3 * a); m.look_at(pc, .45)
    s.n = 8; s.move = move
    s.region(1, *[s.people[k].root for k in ('girl', 'twin_a', 'twin_b', 'grandma')]); s.region(2, s.people['mum'].root); s.region(3, pie); s.region(4, r.parts['banner'], r.parts['garlands'], r.parts['balloons'], r.parts['gifts'], r.parts['rosettes'])


def s2(s):
    r = FL.build_living(False); s.rig(r, window=90, key=48, pendant=40, floor_lamp=46); drop(r, 'chairs', 'table', 'rug')
    g = s.who('girl', 'home', 'stand', (.44, 1.60, 0), 4, dict(mouth='smile')); tgt = (CAL['cx'] - .115, ROOM['y1'] - .045, CAL['cz'] - .075)
    def pose(a=0.):
        g.set_pose('stand', sway=.6 * a); g.reach('L', (tgt[0] - .075, tgt[1] - .06, tgt[2] - .125 + .012 * a), pole=(.3, -.6, -1), palm=(.2, .9, -.3), fingers=(.72, .35, .62), hand='point'); g.look_at((.3, -2.2, 1.45 + .02 * a), .45)
    pose(); s.n = 8; s.move = lambda i, n: pose(math.sin(i / n * TAU)); s.cam((.20, -1.10, 1.42), (.13, 1.9, 1.29), 30)
    s.region(1, g.root); s.region(4, r.parts['calendar']); s.region(5, r.street.root); s.region(6, r.parts['curtains'], r.parts['sill_things'])


def s3(s):
    r = FL.build_living(True); s.rig(r); drop(r, 'table_party', 'banner', 'rosettes', 'gifts', 'chairs', 'table'); st = P.stool('stool', loc=(-.42, .72, 0)); s.near(st)
    g = s.who('girl', 'home', 'hang_garland', (-.42, .74, STOOL['h'] - .004), 4, dict(mouth='smile')); bx = party.deco_box(loc=(.86, .36, 0), r=.35); s.near(bx)
    box = []
    def hang(a=0.):
        g.set_pose('hang_garland', swing=a, spread=.40); g.set_face(mouth='smile')
        s.fg[:] = [o for o in s.fg if o not in box]
        for o in box: bpy.data.objects.remove(o, do_unlink=True)
        box.clear(); L, Rr = [np.array(g.hand_matrix(k).translation) for k in 'LR']; up = np.array([0, -.012, .03]); h = geo.empty('held'); w = .03 * a
        party.garland('held_l', (-2.55, 1.70, 2.36), Rr + up, .30 + w, 'bunting', h, 4, .92); party.garland('held_m', Rr + up, L + up, .035, 'bunting', h, 9, .92) if 0 else None; party.garland('held_r', L + up, (.92, .40, .32), .30 - w, 'bunting', h, 6, .92); box.extend(kids(h)[::-1]); s.fg.append(h); s.held = h
    hang(); s.n = 8; s.move = lambda i, n: hang(math.sin(i / n * TAU)); s.cam((-.14, -2.60, 1.34), (-.14, 1.0, 1.30), 31)
    s.region(1, g.root, st); s.region(2, 'held', bx); s.region(4, r.parts['garlands'], r.parts['balloons']); s.region(5, r.parts['sofa'], r.parts['curtains'], r.parts['cupboard'], r.parts['floor_lamp'], r.parts['rug'], r.parts['pictures'])


def s4(s):
    r = FL.build_kitchen(); s.rig(r); import kitchen as K; (kx, ky), kz = K.KT['loc'], K.KT['z']; s.near(r.parts['table'], r.parts['lamp'])
    ro = load('roast', (kx + .50, ky - .02, kz + .002), (0, 0, .25), 1.22); s.near(ro); g = s.who('grandma', 'home', 'hold_tray', (-.16, .26, 0), 3, dict(mouth='smile', eyes='open'), width=.40); g.show('mitts'); pie = load('pie', (0, 0, 0), (0, 0, .2), 1.42); s.near(pie)
    def pose(a=0.):
        g.set_pose('hold_tray', width=.42, height=1.02 + .012 * a, depth=-.36); g.look_at((-.1 + .25 * a, -2.2, 1.32), .5); c = g.to_world((0, -.36, 1.02 + .012 * a)); pie.location = (c[0], c[1], c[2] + .012); pie.rotation_euler = (math.radians(16), 0, .2)
    pose(); s.n = 8; s.move = lambda i, n: pose(math.sin(i / n * TAU)); s.cam((.10, -2.62, 1.52), (.16, .6, 1.16), 33)
    s.region(1, g.root); s.region(2, pie); s.region(3, ro); s.region(4, *[o for o in kids(r.root) if 'oven' in o.name], r.parts['buns']); s.region(5, *[o for o in kids(r.root) if o.name.split('.')[0] in ('k_shelf_things', 'k_pans', 'k_worktop_things', 'k_shelves', 'k_cabinets', 'k_curtains')])


def s5(s):
    r = FL.build_living(True); s.rig(r, pendant=56); drop(r, 'table_party', 'banner', 'rosettes', 'gifts', 'chair_0', 'chair_1'); t = r.parts['table']; s.near(t, r.parts['chairs']); g = geo.empty('craft'); s.near(g); import materials as M; from geo import Geo, rbox, prism, lathe, sweep, spline
    for k, (x, rz) in enumerate(((TX - .36, .10), (TX + .38, -.10))): c = r.parts[f'chair_{k + 2}']; c.location = (x, .47, 0); c.rotation_euler = (0, 0, rz)
    a = s.who('twin_a', 'home', 'sit_craft', (TX - .36, .46, .0), 10, dict(mouth='smile'), table=TZ, seat=.56); b = s.who('twin_b', 'home', 'sit_craft', (TX + .38, .46, 0), -10, dict(mouth='smile'), table=TZ, seat=.56)
    q = Geo(); rr = np.random.default_rng(4); z = TZ
    for k in range(7): x, y = TX + rr.uniform(-.62, .62), TY + rr.uniform(-.30, .02); q.add(rbox(.21, .148, .0012, .0004, 1).tf(r=(0, 0, rr.uniform(-.6, .6)), loc=(x, y, z + .0015 * (k + 1))), M.paper(PARTY[k % 6]))
    for k, (x, y, R0) in enumerate(((-.14, -.20, .070), (.16, -.24, .060), (.02, -.05, .075), (.60, -.08, .062), (-.62, -.10, .066), (.30, -.10, .05))): q.add(party.folded_star(R0, .020).tf(r=(.08, .05, k), loc=(TX + x, TY + y, z + .022)), M.paper(PARTY[(k + 1) % 6]))
    for k, (x, y) in enumerate(((-.36, -.28), (.42, -.30), (-.02, -.33))): [q.add(p.tf(r=(.12, 0, k), loc=(TX + x, TY + y, z + .018)), m) for p, m in party.rosette(.075, PARTY[(k * 2) % 6], PARTY[(k * 2 + 3) % 6], seed=k)[0]]
    jar = (TX + .02, TY + .22, z); q.add(lathe([(0, .004), (.036, .004), (.040, 0), (.042, .006), (.042, .088), (.038, .088), (.037, .010), (0, .010)], 30, smooth=30).tf(loc=jar), M.ceramic('#3f7f83'))
    for k in range(7): an = k * .9; d = np.array([math.cos(an) * .030, math.sin(an) * .030, .15 + .02 * (k % 3)]); p0 = np.array(jar) + [0, 0, .012]; q.add(sweep([p0, p0 + d * .9], .0042, 6), M.paint(PARTY[k % 6])); q.add(sweep([p0 + d * .9, p0 + d * 1.0], [.0042, .0008], 6), M.paint('#e8c79a'))
    q.obj('craft_things', g, ao=False)
    party.garland('craft_chain', (TX - .80, TY - .06, z + .03), (TX - .22, TY - .36, z + .03), .0, 'chain', g, 3, .8)
    held = []
    def pose(p=0.):
        for o in held: bpy.data.objects.remove(o, do_unlink=True)
        held.clear(); u = math.sin(p * TAU); v = math.cos(p * TAU)
        a.set_pose('sit_craft', table=TZ, seat=.56, lean=4, hands_at={'L': (.090, -.37, TZ + .115 + .010 * u), 'R': (-.090, -.37, TZ + .115 - .010 * u)}, hands={'L': 'pinch', 'R': 'pinch'}); b.set_pose('sit_craft', table=TZ, seat=.56, lean=4, hands_at={'L': (.095, -.36, TZ + .115 + .012 * v), 'R': (-.095, -.37, TZ + .120 + .010 * u)}, hands={'L': 'pinch', 'R': 'pinch'})
        h = geo.empty('held'); pa, pb = [(np.array(c.hand_matrix('L').translation) + np.array(c.hand_matrix('R').translation)) / 2 for c in (a, b)]; q = Geo(); q.add(party.folded_star(.105, .030).tf(r=(math.pi / 2 - .25, .1 * u, .15), loc=pa + [0, -.045, .02]), M.paper('#e0a63f')); q.obj('held_star', h, ao=False); q = Geo(); [q.add(x.tf(r=(math.pi / 2 - .3, .3 * v * .3, -.15), loc=pb + [0, -.045, .03]), m) for x, m in party.rosette(.105, '#b4506a', '#f2dfc0', seed=5)[0]]; q.obj('held_ros', h, ao=False); held.extend(kids(h)[::-1]); s.fg[:] = [o for o in s.fg if _alive(o)] + [h]
        a.look_at((TX + .25, -1.5, 1.02 + .03 * v), .62); b.look_at((TX - .15 + .1 * u, -1.5, .98), .62); a.set_face(mouth='open', mouth_open=.35 + .2 * v)
    pose(); s.n = 8; s.move = lambda i, n: pose(i / n); s.cam((TX, -2.00, 1.40), (TX + .01, .2, 1.06), 35)
    s.region(1, a.root, b.root); s.region(2, 'held'); s.region(3, g); s.region(4, r.parts['garlands'], r.parts['balloons']); s.region(5, r.parts['curtains'], r.parts['cupboard'])


def _alive(o):
    try: return o.name in bpy.data.objects
    except ReferenceError: return False


def s6(s):
    r = FL.build_living(True); s.rig(r, pendant=0, key=75, fill=24, rim=16); drop(r, 'chairs', 'table', 'table_party', 'pendant'); bq = load('bouquet', (0, 0, 0)); s.near(bq)
    m = s.who('mum', 'party', 'hold_bouquet', (.30, .42, 0), 0, dict(mouth='smile', eyes='happy'))
    gm = s.who('grandma', 'party', 'sing', (-.36, .58, 0), 16, dict(mouth='sing'), style='heart'); gi = s.who('girl', 'party', 'sing', (-.92, .20, 0), 30, dict(mouth='sing'), style='open'); a = s.who('twin_a', 'party', 'sing', (.96, .44, 0), -18, dict(mouth='sing'), style='open'); b = s.who('twin_b', 'party', 'sing', (1.46, .14, 0), -32, dict(mouth='open', mouth_open=.6), style='heart')
    def pose(p=0.):
        u = math.sin(p * TAU); m.set_pose('hold_bouquet', sway=.5 * u); m.look_at((.30 - .5 * u, -2.6, 1.40), .4); H = np.array(m.hand_matrix('R').translation); bq.location = H + [0, -.03, -.02]; bq.rotation_euler = (math.radians(14), math.radians(-5), 0)
        for c, q, st in ((gm, 0, 'heart'), (gi, .25, 'open'), (a, .5, 'open'), (b, .75, 'heart')): w = math.sin((p * 2 + q) * TAU); c.set_pose('sing', phase=(p + q) % 1, style=st); c.set_face(mouth='sing' if w > -.2 else 'open', mouth_open=.55 + .25 * w); c.look_at(m.head_center(), .35)
    pose(); s.n = 8; s.move = lambda i, n: pose(i / n); s.cam((.26, -3.15, 1.36), (.27, .4, 1.06), 36)
    s.region(1, gm.root, gi.root, a.root, b.root); s.region(2, bq); s.region(3, m.root); s.region(4, r.parts['banner'], r.parts['garlands'], r.parts['balloons'], r.parts['gifts'], r.parts['rosettes'])


def s7(s):
    r = FL.build_living(True, time='night'); s.rig(r, pendant=10, floor_lamp=20, cupboard_lamp=5, window=130, key=7, fill=7, rim=14, exposure=.05); drop(r, 'chairs', 'table', 'table_party', 'pendant', 'banner'); r.lights['window'].data.color = FL.M.lin('#ffb0a0')[:3]
    cx = WIN['cx']; m = s.who('mum', 'party', 'watch_window', (cx + .78, .98, 0), 168, dict(mouth='smile'), arm='down'); gm = s.who('grandma', 'party', 'watch_window', (cx - .86, 1.0, 0), 194, dict(mouth='smile'), arm='down')
    gi = s.who('girl', 'party', 'watch_window', (cx - .36, 1.10, 0), 176, dict(mouth='open', mouth_open=.5), arm='down', side='L'); a = s.who('twin_a', 'party', 'watch_window', (cx + .04, 1.18, 0), 184, dict(mouth='open', mouth_open=.5), arm='down'); b = s.who('twin_b', 'party', 'watch_window', (cx + .40, 1.12, 0), 172, dict(mouth='smile'), arm='down', side='R')
    def pose(p=0.):
        u = math.sin(p * TAU); v = math.cos(p * TAU)
        for c, arm, sd, yaw, q in ((m, 'down', 'R', .5, u), (gm, 'down', 'R', -.5, -u), (gi, 'down', 'L', -.25, v), (a, 'down', 'R', .1, u), (b, 'down', 'R', .3, -v)): c.set_pose('watch_window', arm=arm, side=sd, phase=p); h = c.head_center(); c.look_at((h[0] - yaw * 1.6 + .12 * q, h[1] + 1.0, h[2] + .55 + .05 * q), .75)
        for c, sd, sg in ((gi, 'L', -1), (a, 'R', 1)): h = c.head_center(); c.reach(sd, (h[0] + sg * .27, h[1] + .16, h[2] + .15 + .012 * (u if sg > 0 else v)), pole=(sg, -.2, -.8), palm=(0, 0, -1), fingers=(sg * .25, .75, .62), hand='point')
    pose(); s.n = 6; s.move = lambda i, n: pose(i / n); s.cam((cx + .02, -2.0, 1.66), (cx, 1.6, 1.38), 31)
    s.region(1, *[c.root for c in s.people.values()]); s.region(4, r.parts['curtains']); s.region(5, r.parts['garlands'], r.parts['balloons'], r.parts['rosettes'], r.parts['floor_lamp'], r.parts['cupboard']); s.region(6, r.street.root)


def cover(s):
    r = FL.build_living(True); s.rig(r, pendant=40, key=56); drop(r, 'chairs', 'banner'); t = r.parts['table']; pie = load('pie', (TX, TY - .02, TZ), (0, 0, .3), 1.55); food.candle_ring(pie, 'pie', 7, .0625, .100); s.near(t, r.parts['table_party'], pie); s.lit += [o for o in kids(pie) if o.get('flame')]; warm_point(s, (TX, TY - .02, TZ + .24), 5)
    s.cam((TX - .08, -2.20, 1.56), (TX - .10, .5, .90), 34); s.region(3, pie)


SHOTS = dict(cover=cover, s1=s1, s2=s2, s3=s3, s4=s4, s5=s5, s6=s6, s7=s7)


# ------------------------------------------------------------------ passes
def setup(w, samples, threads): FL.new_scene(w, int(w * .625), samples, threads); c = bpy.context.scene.cycles; c.adaptive_threshold = .04; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2
def render(path):
    sc = bpy.context.scene; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print(f'[{os.path.basename(os.path.dirname(path))}] {os.path.basename(path)} {time.time() - t:.0f}s', flush=True)
def sets(s):
    fg = {x.name for o in s.fg if _alive(o) for x in kids(o)}
    for c in s.people.values(): fg |= {o.name for o in c.coll.all_objects}
    al = [o for o in bpy.context.scene.objects if o.type not in ('LIGHT', 'CAMERA', 'EMPTY')]; return [o for o in al if o.name in fg], [o for o in al if o.name not in fg]
def only(s, which):
    f, b = sets(s)
    for o in f: o.visible_camera = which in ('fg', 'all')
    for o in b: o.visible_camera = which in ('bg', 'all')
    bpy.context.scene.render.film_transparent = which == 'fg'


def data_mat(kind):
    m = bpy.data.materials.get('pass_' + kind) or bpy.data.materials.new('pass_' + kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    if kind == 'depth': c = nt.nodes.new('ShaderNodeCameraData'); nt.links.new(c.outputs['View Z Depth'], e.inputs[0])
    else:
        i = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(cb.outputs[0], e.inputs[0]); base = 0 if kind == 'id1' else 3
        for k in range(3): q = nt.nodes.new('ShaderNodeMath'); q.operation = 'COMPARE'; q.inputs[1].default_value = base + k + 1; q.inputs[2].default_value = .1; nt.links.new(i.outputs['Object Index'], q.inputs[0]); nt.links.new(q.outputs[0], cb.inputs[k])
    return m


def layers(s, d):
    sc = bpy.context.scene; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'
    for st in ('alive', 'waiting') if 'SKIPW' not in os.environ else ('alive',):
        light_state(s, st)
        for w in ('bg', 'fg'): only(s, w); render(f'{d}/{w}_{st}.png')
    data(s, d)


def data(s, d):
    """depth and regions of both layers as float pictures"""
    sc = bpy.context.scene; light_state(s, 'alive'); sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; vl = bpy.context.view_layer; sm = sc.cycles.samples; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    sc.render.resolution_percentage = 50      # the maps are used at half size
    for o in sc.objects:
        o.pass_index = 0
        if 'glass' in o.name or o.get('flame'): o.hide_render = True
        if o.type == 'LIGHT': o.hide_render = True
    for k, L in s.regions.items():
        for o in L:
            o = bpy.data.objects.get(o) if isinstance(o, str) else o
            col = next((c.coll for c in s.people.values() if c.root == o), None)
            for x in (col.all_objects if col else kids(o)): x.pass_index = k
    street = {x.name for x in kids(s.room.street.root)} if s.room.street else set()
    for w in ('bg', 'fg'):
        only(s, w); sc.render.film_transparent = True
        for kind, n in (('depth', 4), ('id1' if w == 'fg' else 'id2', 16)): sc.cycles.samples = n; vl.material_override = data_mat(kind); render(f'{d}/{w}_{kind}.exr')
    for o in sc.objects: o.pass_index = 1 if o.name in street else 0
    only(s, 'bg'); vl.material_override = data_mat('id1'); render(f'{d}/out.exr'); vl.material_override = None


def loop(s, d, a, b):
    sc = bpy.context.scene; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; light_state(s, 'alive')
    import shutil
    for i in range(a, b):
        j = (s.n // 2 - i) % s.n      # a pure to-and-fro passes every pose twice
        if s.name in ('s2', 's3', 's4') and a == 0 and j < i: shutil.copy(f'{d}/loop_{j:02d}.png', f'{d}/loop_{i:02d}.png'); continue
        s.move(i, s.n); bpy.context.view_layer.update(); only(s, 'fg'); render(f'{d}/loop_{i:02d}.png')


def points(s, d):
    """places of the small effects in the picture (0..1, from the top left) -> points.json"""
    import json; cam = s.camera; inv = cam.matrix_world.inverted(); k = cam.data.lens / 36; r = {}
    def at(p): q = inv @ Vector(p); return [round(.5 + q.x / -q.z * k, 4), round(.5 - q.y / -q.z * k * 1.6, 4)]
    fl = [o for o in bpy.context.scene.objects if o.get('flame')]; r['flames'] = [at(o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)) for o in fl]
    r['mouths'] = {n: at(c.mouth()) for n, c in s.people.items()}; r['heads'] = {n: at(c.head_center()) for n, c in s.people.items()}; r['hands'] = {n: [at(c.hand_matrix(h).translation) for h in 'LR'] for n, c in s.people.items()}
    for n in ('held_l_b', 'held_r_b', 'held_l', 'held_r', 'bunting_left', 'chain_left', 'chain_right', 'stars_cupboard', 'fairy_window'):
        o = bpy.data.objects.get(n)
        if o and o.type == 'MESH': V = [o.matrix_world @ v.co for v in list(o.data.vertices)[::max(1, len(o.data.vertices) // 24)]]; r[n] = [at(v) for v in V]
    for n in ('pie', 'roast', 'bouquet'):
        o = next((o for o in bpy.context.scene.objects if o.name.split('.')[0] == n and o.type == 'EMPTY'), None)
        if o: r[n] = at(o.matrix_world.translation)
    if 'oven' in s.room.anchors: r['oven'] = at(s.room.at('oven'))
    json.dump(r, open(f'{d}/points.json', 'w')); print(r)


if __name__ == '__main__':
    name, what = sys.argv[1:3]; w = int(sys.argv[3]) if len(sys.argv) > 3 else 800; sm = int(sys.argv[4]) if len(sys.argv) > 4 else 16; setup(w, sm, int(os.environ.get('THREADS', 4))); sh = Shot(); sh.name = name; t = time.time(); SHOTS[name](sh); bpy.context.view_layer.update(); print(f'[{name}] scene {time.time() - t:.0f}s', flush=True); d = f'{OUT}/{name}'; os.makedirs(d, exist_ok=True)
    if what == 'test':
        light_state(sh, os.environ.get('STATE', 'alive')); only(sh, 'all')
        if 'FRAME' in os.environ: sh.move(int(os.environ['FRAME']), sh.n)
        if 'CROP' in os.environ: R_ = bpy.context.scene.render; R_.use_border = R_.use_crop_to_border = True; x0, y0, x1, y1 = map(float, os.environ['CROP'].split(',')); R_.border_min_x, R_.border_max_x, R_.border_min_y, R_.border_max_y = x0, x1, 1 - y1, 1 - y0
        render(f'{S}/out/test_{name}' + os.environ.get('TAG', '') + '.png'); [print(k, sorted(c.parts)) for k, c in sh.people.items() if 'PARTS' in os.environ]
    elif what == 'layers': layers(sh, d)
    elif what == 'data': data(sh, d)
    elif what == 'points': points(sh, d)
    elif what == 'loop': a, b = map(int, sys.argv[5].split(':')) if len(sys.argv) > 5 else (0, sh.n); loop(sh, d, a, b)
