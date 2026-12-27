"""Cycles previews of the green parts with the bloom, in the room light of CONTRACT.md.

  nice -n 10 python blender/rose_green_preview.py <view,view> [--q 1] [--px 900] [--spp 64] [--out dir] [--high] [--clay]
views: hero (portrait camera), leaf (macro), hip (sepals from the side, needs --q), under, stem (stem and thorns), back (from the window side)
"""
import sys, os, json, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
import rose_green as G, petalnet as pn
B = '/home/user/of-work/build/'

def arg(k, d): a = sys.argv; return type(d)(a[a.index(k)+1]) if k in a else d
def room(sc):
    def mat(n, c, r=.9): m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; return m
    wall, wood, floor = mat('wall', G.T.lin((229, 221, 206))), mat('wood', G.T.lin((178, 134, 92)), .55), mat('floor', G.T.lin((168, 142, 112)))
    def quad(name, v, m): me = bpy.data.meshes.new(name); me.from_pydata(v, [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    x0, x1, y0, y1, H = -1.75, 1.55, -3.2, .62, 3.; wx0, wx1, wz0, wz1 = -1.30, -.15, 1.02, 2.75
    for a, b, c, d in ((x0, wx0, 0, H), (wx1, x1, 0, H), (wx0, wx1, 0, wz0), (wx0, wx1, wz1, H)): quad('back', [(a, y1, c), (b, y1, c), (b, y1, d), (a, y1, d)], wall)
    for (a, b), (c, d) in (((wx0, wx0), (wz0, wz1)), ((wx1, wx1), (wz0, wz1))): quad('reveal', [(a, y1, c), (a, y1+.22, c), (a, y1+.22, d), (a, y1, d)], wall)
    quad('sill', [(wx0, y1-.06, wz0), (wx1, y1-.06, wz0), (wx1, y1+.22, wz0), (wx0, y1+.22, wz0)], wall)
    quad('floor', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], floor); quad('ceil', [(x0, y0, H), (x1, y0, H), (x1, y1, H), (x0, y1, H)], wall); quad('l', [(x0, y0, 0), (x0, y1, 0), (x0, y1, H), (x0, y0, H)], wall); quad('r', [(x1, y0, 0), (x1, y1, 0), (x1, y1, H), (x1, y0, H)], wall)
    quad('table', [(-.95, -.40, .9), (.95, -.40, .9), (.95, .40, .9), (-.95, .40, .9)], wood)
    for i in range(3):                                                             # glazing bars throw their shadow
        x = wx0+(wx1-wx0)*(i/2); quad('bar', [(x-.018, y1+.11, wz0), (x+.018, y1+.11, wz0), (x+.018, y1+.11, wz1), (x-.018, y1+.11, wz1)], wall)
    for i in range(5): z = wz0+(wz1-wz0)*i/4; quad('bar', [(wx0, y1+.11, z-.012), (wx1, y1+.11, z-.012), (wx1, y1+.11, z+.012), (wx0, y1+.11, z+.012)], wall)
    def light(typ, loc, dr, e, col, size=None, ang=None):
        l = bpy.data.lights.new(typ, typ); l.energy = e; l.color = col
        if size: l.shape = 'RECTANGLE'; l.size, l.size_y = size
        if ang: l.angle = np.radians(ang)
        o = bpy.data.objects.new(typ, l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = Vector(dr).to_track_quat('-Z', 'Y').to_euler(); return o
    light('SUN', (0, 0, 5), (.78, -.46, -.42), 7.5, (1, .86, .70), ang=1.6)
    light('AREA', ((wx0+wx1)/2, y1+.25, (wz0+wz1)/2), (0, -1, -.12), 34, (.86, .93, 1), (1.15, 1.73)); light('AREA', (0, -2.9, 1.6), (0, 1, -.05), 36, (.95, .97, 1), (2.5, 2.))

def camera(sc, pos, tgt, lens, f=None, focus=None):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; o.location = pos; o.rotation_euler = (Vector(tgt)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); c.lens = lens; c.sensor_width = 36; c.clip_start = .01
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = focus or (Vector(tgt)-Vector(pos)).length
    return o

def petals(sc, q, M):
    f = sorted(glob.glob(B+'rose_bloom_[0-9]*.npz')+glob.glob(B+'rose_bloom_wip.npz'), key=os.path.getmtime)
    if not f: return
    z = np.load(B+'rose_bloom_1.npz' if os.path.exists(B+'rose_bloom_1.npz') else f[-1])
    import render_rose as R
    if '--clay' in sys.argv: m = bpy.data.materials.new('p'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.8, .5, .5, 1)
    else: m = R.petal_material()
    o = R.petals_object(z, pn.ROSE, q, m, res=(40, 50)); o.matrix_world = M; return o

def main():
    views = sys.argv[1].split(','); q = arg('--q', 1.); px = arg('--px', 900); spp = arg('--spp', 64); out = arg('--out', '/home/user/of-work/renders/rose_green'); os.makedirs(out, exist_ok=True); tag = arg('--tag', '')
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_denoising = True; cy.max_bounces = 10; cy.diffuse_bounces = 5; cy.transparent_max_bounces = 24; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .015
    cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = arg('--threads', 2); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = arg('--ev', .55)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    room(sc); H = np.eye(4); H[:3, :3] = G.HERO; H[:3, 3] = (.45, -.20, 1.17); M = Matrix(H.tolist()); mats = G.materials(); parts, info, st = G.build_all('--high' in sys.argv)
    for k, v in parts.items(): G.to_object(k, v, sc.collection, mats).matrix_world = M
    if '--nosepals' not in sys.argv:
        import rose_sepals
        for o in rose_sepals.to_blender(sc.collection, mats, q): o.matrix_world = M
    if '--nopetals' not in sys.argv: petals(sc, q, M)
    W = lambda p: tuple(G.HERO@np.asarray(p, float)+H[:3, 3]); c = np.array(W((0, 0, 0)))
    for v in views:
        sc.render.resolution_x, sc.render.resolution_y = px, int(px*3/4)
        if v == 'hero': camera(sc, (.25, -1.15, 1.30), (.45, -.20, 1.165), 85, 5.6, .965)
        if v == 'plant': camera(sc, (.25, -1.15, 1.30), (.45, -.20, 1.09), 60, 11, .965)
        if v == 'leaf': t = info[1][0][0].mean(0) if False else info[arg('--leaf', 1)][arg('--lf', 0)][0].mean(0); t = np.array(W(t)); d = np.array([-.10, -.30, .26]); camera(sc, t+d*.62, t, 85, 11)
        if v == 'leafback': t = np.array(W(info[1][0][0].mean(0))); camera(sc, t+np.array([.05, -.22, -.20])*.8, t, 85, 11)
        if v == 'hip': sc.render.resolution_y = px; t = np.array(W((0, 0, .004 if q > .4 else .014))); camera(sc, t+np.array([-.08, -.30, .02]), t, 125 if q > .4 else 120, 16)
        if v == 'hip2': sc.render.resolution_y = px; t = np.array(W((0, 0, .004 if q > .4 else .014))); camera(sc, t+np.array([.24, -.18, -.06]), t, 125 if q > .4 else 120, 16)
        if v == 'under': sc.render.resolution_y = px; t = np.array(W((0, 0, -.004))); camera(sc, t+np.array([-.03, -.17, -.22]), t, 100, 16)
        if v == 'stem': sc.render.resolution_x, sc.render.resolution_y = int(px*.6), px; t = np.array(W(st.c(.108))); camera(sc, t+np.array([-.08, -.36, .06]), t, 110, 16)
        if v == 'back': t = np.array(W((0, 0, -.05))); camera(sc, t+np.array([.75, .30, .15]), t, 70, 16)
        sc.render.filepath = f'{out}/{v}{tag}.png'; bpy.ops.render.render(write_still=True); print(sc.render.filepath, flush=True)
if __name__ == '__main__': main()
