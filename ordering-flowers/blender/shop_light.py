"""shop_light.py - light of the florist's shop: cameras, three light groups, lightmap bakes, probes, judged renders.

    P=/home/user/of-work/venv/bin/python
    $P blender/shop_light.py bake     # lm_*.exr, ao_*.exr/png on UV1, 1024 px, two atlases: table, room
    $P blender/shop_light.py probes   # probe_*.exr (hero bloom), probe2_*.exr
    $P blender/shop_light.py view     # renders/shop/{portrait,wide,table_macro}.png
    $P blender/shop_light.py mixjson  # light_mix.json (units, sun, weights, probe mapping)
    $P blender/shop_light.py check    # window_gobo.json and the lightmaps against Cycles
    $P blender/shop_light.py all

Works on /home/user/of-work/build/shop_shell.blend (written by shop_shell.py, which calls setup_scene() here).
Light groups stay linear and separate; MIX below holds the strength at which the picture is right.
"""
import sys, os, math, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import shop_shell as S
BUILD = S.BUILD; REN = '/home/user/of-work/renders/shop'; TMP = '/home/user/of-work/build/_shop_tmp'
LIB = '/home/user/of-work/pylib_shop'                                  # OpenEXR (pip install --target), reading light-group passes
GROUPS = ('sun', 'sky', 'front')
# strength and colour of the three groups (linear Rec.709).  Everything that leaves this script - lightmaps, probes,
# the lights in the .blend - already contains it: at runtime the group weights are 1, 1, 1.
MIX = dict(sun=(28.0, 24.6, 17.0),       # W/m2 on a surface facing the sun = Blender sun strength
           sky=(5.2, 5.5, 5.6),       # multiplies the gradient dome of setup_scene (its horizon is about 0.95)
           front=(1.95, 2.02, 1.95))      # radiance of the shop-front panel
VIEW = 2.3                               # radiance of the gradient the camera sees outside (the lighting strength would be plain white)
GLINT = 400.0                            # watts of the soft window-light patch on the wall, relative to front = 1
EXPOSURE = 0.0; LOOK = 'Medium High Contrast'
PROBES = dict(probe=(0.45, -0.20, 1.17), probe2=(-0.4, 0.0, 1.15))
MACRO = dict(loc=(0.13, -0.74, 1.17), to=(0.17, -0.10, 0.90), lens=60)

def look_at(o, to):
    from mathutils import Vector
    o.rotation_euler = (Vector(to) - o.location).to_track_quat('-Z', 'Y').to_euler()

def setup_scene(bpy):
    sc = bpy.context.scene; vl = sc.view_layers[0]
    rig = bpy.data.collections.new('light_rig'); sc.collection.children.link(rig); ref = bpy.data.collections.new('scale_ref'); sc.collection.children.link(ref)
    for g in GROUPS: vl.lightgroups.add(name=g)
    # --- sun
    l = bpy.data.lights.new('sun', 'SUN');  l.angle = math.radians(1.6); o = bpy.data.objects.new('sun', l); rig.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = Vector(S.SUN_D).to_track_quat('-Z', 'Y').to_euler(); o.location = (-3, 3.4, 3.6); o.lightgroup = 'sun'
    # --- sky: soft gradient dome seen through the window; below the horizon the bounce of a pale courtyard
    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); cr = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; nt.links.new(mr.outputs[0], cr.inputs[0])
    e = cr.color_ramp; e.interpolation = 'EASE'
    stops = [(0.0, (.42, .40, .35)), (.44, (.55, .53, .47)), (.505, (.85, .85, .81)), (.60, (.95, .98, 1.0)), (1.0, (.62, .76, .98))]
    while len(e.elements) < len(stops): e.elements.new(.5)
    for el, (p, c) in zip(e.elements, stops): el.position = p; el.color = (*c, 1)
    tint = nt.nodes.new('ShaderNodeMix'); tint.name = 'tint'; tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs[0].default_value = 1; nt.links.new(cr.outputs[0], tint.inputs[6])
    lp = nt.nodes.new('ShaderNodeLightPath'); vw = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(mr.outputs[0], vw.inputs[0]); e = vw.color_ramp; e.interpolation = 'EASE'       # what the camera sees outside
    vs = [(.40, (.62, .60, .50)), (.475, (.80, .78, .69)), (.52, (1.0, .985, .93)), (.70, (.86, .95, 1.0))]
    while len(e.elements) < len(vs): e.elements.new(.5)
    for el, (p, c) in zip(e.elements, vs): el.position = p; el.color = (*c, 1)
    cam = nt.nodes.new('ShaderNodeMath'); cam.name = 'camera_view'; cam.operation = 'MULTIPLY'; cam.inputs[1].default_value = 1; nt.links.new(lp.outputs['Is Camera Ray'], cam.inputs[0]); vm = nt.nodes.new('ShaderNodeMix'); vm.data_type = 'RGBA'; vm.name = 'view_gain'; vm.blend_type = 'MULTIPLY'; vm.inputs[0].default_value = 1; nt.links.new(vw.outputs[0], vm.inputs[6])
    sw = nt.nodes.new('ShaderNodeMix'); sw.data_type = 'RGBA'; nt.links.new(cam.outputs[0], sw.inputs[0]); nt.links.new(tint.outputs[2], sw.inputs[6]); nt.links.new(vm.outputs[2], sw.inputs[7]); nt.links.new(sw.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 1; w.lightgroup = 'sky'; w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 256
    p = bpy.data.lights.new('window_portal', 'AREA'); p.shape = 'RECTANGLE'; p.size = S.OPEN_X[1] - S.OPEN_X[0]; p.size_y = S.OPEN_Z[1] - S.OPEN_Z[0]; p.cycles.is_portal = True; o = bpy.data.objects.new('window_portal', p); rig.objects.link(o); o.location = (S.XC, 0.765, sum(S.OPEN_Z) / 2); look_at(o, (S.XC, -5, sum(S.OPEN_Z) / 2))
    # --- front: the big shop window behind the camera (the panel shines into the room only)
    me = bpy.data.meshes.new('front_panel'); X, Z = 1.25, 1.0; cz = 1.95; me.from_pydata([(-X, 0, cz - Z), (X, 0, cz - Z), (X, 0, cz + Z), (-X, 0, cz + Z)], [], [(0, 3, 2, 1)]); me.update(); o = bpy.data.objects.new('front_panel', me); rig.objects.link(o); o.location = (-0.46, -2.9, 0); o.lightgroup = 'front'
    m = bpy.data.materials.new('front_light'); m.use_nodes = True; nt = m.node_tree; nt.nodes.remove(nt.nodes['Principled BSDF']); em = nt.nodes.new('ShaderNodeEmission'); em.name = 'front_em'; geo = nt.nodes.new('ShaderNodeNewGeometry'); mt = nt.nodes.new('ShaderNodeMath'); mt.operation = 'SUBTRACT'; mt.inputs[0].default_value = 1; nt.links.new(geo.outputs['Backfacing'], mt.inputs[1]); gp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], gp.inputs[0]); gr = nt.nodes.new('ShaderNodeMapRange'); nt.links.new(gp.outputs[0], gr.inputs[0]); gr.inputs[1].default_value = -1.71; gr.inputs[2].default_value = .79; gr.inputs[3].default_value = 1.75; gr.inputs[4].default_value = .25   # brighter on the window side
    mg = nt.nodes.new('ShaderNodeMath'); mg.operation = 'MULTIPLY'; nt.links.new(mt.outputs[0], mg.inputs[0]); nt.links.new(gr.outputs[0], mg.inputs[1]); nt.links.new(mg.outputs[0], em.inputs[1]); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0]); me.materials.append(m)
    if me.polygons[0].normal.y < 0: me.flip_normals()
    # --- a faint glint: a pane across the street throws a soft patch of window light on the wall right of the hero.
    # It passes above the bloom and never touches the table; belongs to the `front` group.
    import cv2
    N = 160; x0, x1, z0, z1 = .30, 1.55, .80, 2.20; gx, gz = np.meshgrid(np.linspace(x0, x1, N), np.linspace(z0, z1, N)); wx = gx + .05 * (S.fbm(gx / .5, gz / .4, 701, 2) - .5) + .10 * (gz - 1.4); wz = gz + .05 * (S.fbm(gx / .4, gz / .5, 702, 2) - .5) - .05 * (gx - .8); G = np.zeros((N, N), np.float32)
    for i in range(2):
        for j in range(3): a, b = .555 + i * .335, 1.06 + j * .315; G = np.maximum(G, ((np.abs(wx - a) < .148) & (np.abs(wz - b) < .138)).astype(np.float32) * (1 - .22 * i) * (1 - .10 * j))
    G = cv2.GaussianBlur(G, (0, 0), .030 * N / (x1 - x0)); im = bpy.data.images.new('front_glint', N, N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([G, G, G, np.ones_like(G)]).ravel()); im.update(); im.pack()
    P = (1.25, -3.05, 2.80); l = bpy.data.lights.new('front_glint', 'POINT'); l.shadow_soft_size = .05; l.energy = GLINT; o = bpy.data.objects.new('front_glint', l); rig.objects.link(o); o.location = P; o.lightgroup = 'front'; l.use_nodes = True; nt = l.node_tree; em = nt.nodes['Emission']; em.name = 'front_em'
    ge = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(ge.outputs['Position'], sp.inputs[0]); cb = nt.nodes.new('ShaderNodeCombineXYZ'); tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; tx.extension = 'CLIP'; D = S.WALL_Y - P[1]
    ge = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(ge.outputs['Normal'], sp.inputs[0])
    for k, (o_, lo, hi, p0) in enumerate(((0, x0, x1, P[0]), (2, z0, z1, P[2]))):                                    # direction -> point on the wall -> texture coordinate
        dv = nt.nodes.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; nt.links.new(sp.outputs[o_], dv.inputs[0]); nt.links.new(sp.outputs[1], dv.inputs[1]); ma = nt.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; nt.links.new(dv.outputs[0], ma.inputs[0]); ma.inputs[1].default_value = D / (hi - lo); ma.inputs[2].default_value = (p0 - lo) / (hi - lo); nt.links.new(ma.outputs[0], cb.inputs[k])
    fw = nt.nodes.new('ShaderNodeMath'); fw.operation = 'GREATER_THAN'; nt.links.new(sp.outputs[1], fw.inputs[0]); fw.inputs[1].default_value = .05; mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(cb.outputs[0], tx.inputs[0]); nt.links.new(tx.outputs[0], mu.inputs[0]); nt.links.new(fw.outputs[0], mu.inputs[1]); nt.links.new(mu.outputs[0], em.inputs[1])
    # --- the wall behind the camera: only for the bounce, not exported
    me = bpy.data.meshes.new('front_wall_bake_only'); a, b, y, c = S.LEFT_X - .05, S.RIGHT_X + .05, S.FRONT_Y, S.CEIL_Z + .05; me.from_pydata([(a, y, -.05), (b, y, -.05), (b, y, c), (a, y, c)], [], [(0, 3, 2, 1)]); o = bpy.data.objects.new('front_wall_bake_only', me); rig.objects.link(o); me.materials.append(bpy.data.materials['plaster'])
    me.uv_layers.new(name='UV0')
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.ones(16, np.float32))
    # --- cameras
    def cam(name, loc, to, lens, fstop, focus):
        c = bpy.data.cameras.new(name); c.lens = lens; c.sensor_width = 36; c.sensor_height = 27; c.clip_start = .02; c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = float(np.linalg.norm(np.array(focus) - loc)); c.dof.aperture_blades = 0; o = bpy.data.objects.new(name, c); rig.objects.link(o); o.location = loc; look_at(o, to); return o
    H = tuple(S.HERO); sc.camera = cam('cam_portrait', (.25, -1.15, 1.22), H, 85, 4.0, H); cam('cam_wide', (0.02, -2.42, 1.50), (0.0, .10, 1.14), 35, 5.6, (.2, -.2, 1.0)); cam('cam_macro', MACRO['loc'], MACRO['to'], MACRO['lens'], 10, MACRO['to']); cam('cam_window', (-.55, -1.05, 1.50), (-.70, .70, 1.42), 50, 8, (-.70, .66, 1.3))
    # --- scale reference: grey sphere 8.5 cm on a thin stem
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.0425, location=H); s = bpy.context.object; s.name = 'ref_sphere'; bpy.ops.object.shade_smooth(); bpy.ops.mesh.primitive_cylinder_add(radius=.0022, depth=H[2] - .0425 - S.TOP_Z, vertices=16, location=(H[0], H[1], (H[2] - .0425 + S.TOP_Z) / 2)); st = bpy.context.object; st.name = 'ref_stem'
    m = bpy.data.materials.new('ref_grey'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.5, .5, .5, 1); b.inputs['Roughness'].default_value = .6
    for q in (s, st):
        q.data.materials.append(m)
        for c in list(q.users_collection): c.objects.unlink(q)
        ref.objects.link(q)
    # --- render settings
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.max_bounces = 10; cy.diffuse_bounces = 8; cy.glossy_bounces = 4; cy.sample_clamp_indirect = 12; cy.blur_glossy = .6; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.use_denoising = False; cy.use_adaptive_sampling = False
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.resolution_x, sc.render.resolution_y = 1200, 900; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = LOOK if LOOK == 'None' else 'AgX - ' + LOOK; sc.view_settings.exposure = EXPOSURE
    apply_mix(bpy, MIX)

def apply_mix(bpy, mix):
    """set colour and strength of the three groups in the scene"""
    m = {g: np.ones(3) * np.array(mix[g], float) for g in GROUPS}; k = max(m['sun'].max(), 1e-9); l = bpy.data.lights['sun']; l.energy = m['sun'].max(); l.color = m['sun'] / k
    t = bpy.data.worlds['sky'].node_tree.nodes['tint']; t.clamp_result = False; t.inputs[7].default_value = (*m['sky'], 1); bpy.data.worlds['sky'].node_tree.nodes['view_gain'].inputs[7].default_value = (*[VIEW * a / b for a, b in zip(m['sky'], MIX['sky'])], 1); bpy.data.lights['front_glint'].node_tree.nodes['front_em'].inputs[0].default_value = (*(m['front'] * (1.06, .98, .80)), 1); bpy.data.materials['front_light'].node_tree.nodes['front_em'].inputs[0].default_value = (*m['front'], 1)

def open_scene(unit=True):
    import bpy
    bpy.ops.wm.open_mainfile(filepath=BUILD + '/shop_shell.blend'); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('SHOP_THREADS', 2))
    if unit: apply_mix(bpy, dict(sun=1, sky=1, front=1))
    os.makedirs(TMP, exist_ok=True); os.makedirs(REN, exist_ok=True); return bpy, sc

# ------------------------------------------------------------------------------------------ exr and denoise helpers
def read_exr(path):
    sys.path.insert(0, LIB) if LIB not in sys.path else None
    import OpenEXR
    with OpenEXR.File(path, separate_channels=True) as f:
        out = {}
        for i, p in enumerate(f.parts):
            for k, c in f.channels(i).items():
                k = k if k not in out else (p.name() + '.' + k); out[k] = np.array(c.pixels, np.float32)
        return out
def write_exr(path, a, half=True):
    sys.path.insert(0, LIB) if LIB not in sys.path else None
    import OpenEXR
    a = np.ascontiguousarray(a.astype(np.float16 if half else np.float32)); hd = dict(compression=OpenEXR.ZIP_COMPRESSION, type=OpenEXR.scanlineimage)
    with OpenEXR.File(hd, {'RGB': a} if a.ndim == 3 else {'Y': a}) as f: f.write(path)

def denoise(bpy, rgb, albedo=None, normal=None):
    """OpenImageDenoise through Blender's compositor. arrays [h,w,3], row 0 = top"""
    H, W = rgb.shape[:2]; sc = bpy.data.scenes.new('dn'); cam = bpy.data.objects.new('dn', bpy.data.cameras.new('dn')); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    g = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); sc.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); d = g.nodes.new('CompositorNodeDenoise'); o = g.nodes.new('NodeGroupOutput'); ims = []
    for sock, a in (('Image', rgb), ('Albedo', albedo), ('Normal', normal)):
        if a is None: continue
        im = bpy.data.images.new('dn_' + sock, W, H, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([a[::-1], np.ones((H, W))]).astype(np.float32).ravel()); im.update(); im.pack(); n = g.nodes.new('CompositorNodeImage'); n.image = im; g.links.new(n.outputs[0], d.inputs[sock]); ims.append(im)
    g.links.new(d.outputs[0], o.inputs[0]); r = sc.render; r.use_compositing = True; r.compositor_device = 'CPU'; r.compositor_precision = 'FULL'; r.compositor_denoise_device = 'CPU'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = f'{TMP}/dn_{os.getpid()}.exr'
    bpy.ops.render.render(write_still=True, scene=sc.name); c = read_exr(r.filepath); out = np.dstack([c[k] for k in 'RGB'])
    for im in ims: bpy.data.images.remove(im)
    bpy.data.node_groups.remove(g); bpy.data.scenes.remove(sc); bpy.data.objects.remove(cam); return np.maximum(out, 0)

def render_groups(bpy, sc, cam, w, h, spp, dn=True):
    """one render, three linear images (unit lights) + albedo and normal"""
    vl = sc.view_layers[0]; vl.cycles.denoising_store_passes = True; sc.camera = cam; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100; sc.cycles.samples = spp; sc.render.use_compositing = False
    s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '32'; sc.render.filepath = f'{TMP}/r_{os.getpid()}.exr'; t = time.time(); bpy.ops.render.render(write_still=True); c = read_exr(sc.render.filepath); L = vl.name
    get = lambda p, ch: np.dstack([c[f'{L}.{p}.{k}'] for k in ch])
    out = {g: get(f'Combined_{g}', 'RGB') for g in GROUPS}; alb = get('Denoising Albedo', 'RGB'); nrm = get('Denoising Normal', 'XYZ'); print(cam.name, w, h, spp, 'spp', round(time.time() - t), 's')
    if dn: out = {g: denoise(bpy, a, np.clip(alb, 0, 1), nrm) for g, a in out.items()}
    return out

def tonemap(bpy, img, path, exposure=0.0, look='None', transform='AgX'):
    """linear rec709 -> png through Blender's own view transform"""
    H, W = img.shape[:2]; im = bpy.data.images.new('tm', W, H, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(np.dstack([img[::-1], np.ones((H, W))]).astype(np.float32).ravel()); im.update()
    sc = bpy.data.scenes.new('tm'); v = sc.view_settings; v.view_transform = transform; v.look = look if look == 'None' else 'AgX - ' + look; v.exposure = exposure; s = sc.render.image_settings; s.file_format = 'PNG'; s.color_mode = 'RGB'; s.color_depth = '8'; im.save_render(path, scene=sc); bpy.data.scenes.remove(sc); bpy.data.images.remove(im)
def mixed(g, mix): return sum(g[k] * np.array(mix[k], np.float32) for k in GROUPS)

# ------------------------------------------------------------------------------------------ jobs
def job_view(names=('portrait', 'wide', 'macro'), scale=1.0, spp=48, tag='', mix=None, save_groups=True):
    bpy, sc = open_scene(); r = {}
    for n in names:
        cam = bpy.data.objects['cam_' + n]
        for o in bpy.data.collections['scale_ref'].objects: o.hide_render = n == 'macro'
        g = render_groups(bpy, sc, cam, int(1200 * scale), int(900 * scale), spp); np.savez(f'{TMP}/view_{n}{tag}.npz', **{k: v.astype(np.float16) for k, v in g.items()}); tonemap(bpy, mixed(g, mix or MIX), f'{REN}/' + {'macro': 'table_macro'}.get(n, n) + f'{tag}.png', EXPOSURE, LOOK)

def job_retone(tag='', out='', **kw):
    """re-mix saved groups without rendering"""
    import bpy
    for n in ('portrait', 'wide', 'macro'):
        p = f'{TMP}/view_{n}{tag}.npz'
        if os.path.exists(p): z = np.load(p); tonemap(bpy, mixed({k: z[k].astype(np.float32) for k in GROUPS}, kw.get('mix', MIX)), f'{REN}/' + {'macro': 'table_macro'}.get(n, n) + f'{out or tag}.png', kw.get('exposure', EXPOSURE), kw.get('look', LOOK))

def uv_islands(o, size):
    """coverage and island ids of a mesh in UV1 (row 0 = top)"""
    import cv2
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UV1'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * size; uv[:, 1] = size - uv[:, 1]; cov = np.zeros((size, size), np.uint8)
    for p in me.polygons: cv2.fillPoly(cov, [np.round((uv[list(p.loop_indices)] - .5) * 16).astype(np.int32)], 255, shift=4)
    return cov

ATL = dict(table=('table_top', 'table_frame'), room=('walls', 'floor', 'window_frame', 'sill'))
def job_bake(spp=32, which=None, size=1024):
    from scipy import ndimage as ndi
    bpy, sc = open_scene(); sc.cycles.samples = spp; ob = bpy.data.objects
    for o in bpy.data.collections['scale_ref'].objects: o.hide_render = True
    for m in bpy.data.materials:                                            # lightmaps carry no relief: the normal maps act at runtime
        if m.node_tree and 'Principled BSDF' in m.node_tree.nodes:
            for l in list(m.node_tree.nodes['Principled BSDF'].inputs['Normal'].links): m.node_tree.links.remove(l)
    def lights(g): ob['sun'].hide_render = g != 'sun'; apply_mix(bpy, dict(sun=1, sky=float(g == 'sky'), front=float(g == 'front'))); ob['front_panel'].hide_render = ob['front_glint'].hide_render = g != 'front'; ob['window_portal'].hide_render = g != 'sky'
    img = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Non-Color'
    for m in bpy.data.materials:
        if m.node_tree: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'bake'; m.node_tree.nodes.active = n
    jobs = [(a, n, g, t, f) for a in ATL for n, g, t, f in (('lm_sky', 'sky', 'DIFFUSE', {'DIRECT', 'INDIRECT'}), ('lm_front', 'front', 'DIFFUSE', {'DIRECT', 'INDIRECT'}), ('lm_sun_indirect', 'sun', 'DIFFUSE', {'INDIRECT'}), ('lm_sun_direct', 'sun', 'DIFFUSE', {'DIRECT'}), ('ao', None, 'AO', None))]
    for a, name, g, typ, flt in jobs:
        if which and f'{name}_{a}' not in which and name not in which and a not in which: continue
        t0 = time.time(); lights(g); img.pixels.foreach_set(np.full(size * size * 4, -1, np.float32)); img.update(); sc.cycles.samples = 24 if name == 'lm_sun_direct' else (48 if typ == 'AO' else spp)
        sc.world.light_settings.distance = 0.6
        for o in bpy.context.view_layer.objects: o.select_set(o.name in ATL[a])
        bpy.context.view_layer.objects.active = ob[ATL[a][0]]; k = dict(pass_filter=flt) if flt else {}
        bpy.ops.object.bake(type=typ, uv_layer='UV1', margin=0, use_clear=False, target='IMAGE_TEXTURES', save_mode='INTERNAL', **k)
        x = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(x); x = x.reshape(size, size, 4)[::-1]; rgb = x[..., :3].copy(); ok = (rgb >= 0).all(-1) & np.isfinite(rgb).all(-1)
        if a == 'room':                                                     # the floor runs 3 cm under the walls: those texels see the outside and would draw a bright line along the skirting
            x0, y0, du, dv = json.load(open(BUILD + '/shop_uv1.json'))['room']['floor:s']; iy, ix = np.mgrid[:size, :size] + .5; fx, fy = (ix - x0) / du, (size - iy - y0) / dv; W, D = S.RIGHT_X - S.LEFT_X, S.WALL_Y - S.FRONT_Y
            on = (fx > -.02) & (fx < W + .02) & (fy > -.02) & (fy < D + .02); ok &= ~(on & ~((fx > .045) & (fx < W - .045) & (fy > .045) & (fy < D - .045)))
        lab, n = ndi.label(ndi.binary_dilation(ok, iterations=1)); _, (iy, ix) = ndi.distance_transform_edt(~ok, return_indices=True); d = ndi.distance_transform_edt(~ok); fill = rgb[iy, ix]; rng = np.random.default_rng(1); ids = rng.random((n + 1, 3), dtype=np.float32)[lab[iy, ix]]
        dn = denoise(bpy, fill, ids) if name != 'lm_sun_direct' else fill
        # islands stay sharp against each other: take the clean value inside, spread it outwards for bilinear and mips
        dn = dn[iy, ix]; far = np.clip((d - 10) / 20, 0, 1)[..., None]; mean = dn[ok].mean(0); dn = dn * (1 - far) + mean * far
        if typ == 'AO': dn = np.clip(dn, 0, 1); write_exr(f'{BUILD}/ao_{a}.exr', dn[..., 0]); import cv2; cv2.imwrite(f'{BUILD}/ao_{a}.png', np.clip(dn[..., 0] * 255 + .5, 0, 255).astype(np.uint8))
        else: dn = dn * np.array(MIX[g], np.float32); write_exr(f'{BUILD}/{name}_{a}.exr', dn)
        print('BAKE', name, a, 'mean', dn[ok].mean(0).round(4), 'max', dn[ok].max().round(3), round(time.time() - t0), 's', flush=True)

def job_probes(spp=96, w=1024, h=512, names=('probe', 'probe2')):
    bpy, sc = open_scene(); cam = bpy.data.objects.new('pano', bpy.data.cameras.new('pano')); sc.collection.objects.link(cam); c = cam.data; c.type = 'PANO'
    tgt = c if hasattr(c, 'panorama_type') else c.cycles; tgt.panorama_type = 'EQUIRECTANGULAR'; cam.rotation_euler = (math.pi / 2, 0, 0)      # centre of the picture looks along +Y, up = +Z
    sc.world.node_tree.nodes['camera_view'].inputs[1].default_value = 0                                          # reflections and probes see the true brightness of the window
    for o in bpy.data.collections['scale_ref'].objects: o.hide_render = True
    for n, p in [(k, PROBES[k]) for k in names]:
        cam.location = p; g = render_groups(bpy, sc, cam, w, h, spp)
        for k, v in g.items(): v = v * np.array(MIX[k], np.float32); write_exr(f'{BUILD}/{n}_{k}.exr', v); print('PROBE', n, k, v.mean((0, 1)).round(4), v.max().round(2))
        tonemap(bpy, sum(g[k] * np.array(MIX[k], np.float32) for k in GROUPS), f'{REN}/_{n}.png', EXPOSURE, LOOK)

def job_mixjson():
    J = dict(
        units='All lm_*.exr hold the radiance of a perfectly white diffuse surface = irradiance / pi, linear Rec.709, full strength (group weights 1,1,1). Outgoing diffuse light = albedo * (lm_sun_indirect + lm_sky + lm_front) + direct sun. '
              'three.js: lightMap expects irradiance, so use lightMapIntensity = pi (or multiply the sum by albedo directly). Probes hold radiance in the same scale.',
        group_weights=dict(sun=1, sky=1, front=1),
        sun=dict(irradiance_rgb_W_m2=list(MIX['sun']), irradiance_W_m2=MIX['sun'][0], colour_linear=[round(c / MIX['sun'][0], 4) for c in MIX['sun']], direction=[round(float(v), 6) for v in S.SUN_D], angular_diameter_deg=1.6,
                 note='irradiance on a surface facing the sun = Blender sun strength 28.0 with this colour. Direct diffuse radiance = albedo / pi * irradiance * max(0, n.(-d)) * window shadow. three.js DirectionalLight: intensity 28.0, same colour. Not contained in any lm_*_indirect map; lm_sun_direct_* is the ready-made direct part (with window shadow) for places where the runtime does not compute it.'),
        sky=dict(dome_multiplier_rgb=list(MIX['sky']), note='gradient dome outside the window, radiance through the panes as read back from probe_sky.exr: about (4.9, 5.4, 5.6) 10-20 deg above the horizon, (3.9, 4.7, 5.5) at 40 deg, (4.1, 4.3, 4.1) just below it. The picture seen through the glass is shown at radiance %.1f (lighting strength would be plain white); probes contain the true strength' % VIEW),
        front=dict(panel_radiance_rgb=list(MIX['front']), note='2.5 x 2 m panel at y=-2.9, centre x=-0.46 z=1.95, 1.75x at the window side falling to 0.25x at the other; plus a soft pale patch of window light on the back wall (x 0.40-1.05, z 0.9-1.85), a reflection from across the street, already inside lm_front_room; it does not touch the bloom or the table'),
        tonemapping=dict(blender_view='AgX', blender_look='AgX - ' + LOOK, exposure_ev=EXPOSURE, browser='three.js AgXToneMapping with toneMappingExposure %.3f is AgX without the look; the look is contrast 1.2 around middle grey in log2 and must go inside the AgX function, after the inset matrix and log2 encoding: with ev01=(log2(c)+12.47393)/16.5 insert ev01=(ev01-0.60606)*1.2+0.60606 before the sigmoid' % 2 ** EXPOSURE),
        probes=dict(positions={k: list(v) for k, v in PROBES.items()}, files='probe_{sun,sky,front}.exr, probe2_{sun,sky,front}.exr, 1024x512 radiance; sun without the sun disc',
                    mapping='u from the left, v from the top, lon=(u-0.5)*2pi, lat=(0.5-v)*pi: direction = (cos(lat)*sin(lon), cos(lat)*cos(lon), sin(lat)) in Blender axes. Picture centre = +Y (window wall), right quarter = +X, left quarter = -X, edges = -Y (shop front), top = +Z. '
                            'In the Y-up glb frame (X,Y,Z)=(x,z,-y); three.js equirectangular sampling has +X in the centre, so sample this file at u = u_three + 0.25'),
        lightmaps=dict(uv='UV1 = TEXCOORD_1', size=1024, table=list(ATL['table']), room=list(ATL['room']), files=['lm_sun_indirect', 'lm_sky', 'lm_front', 'lm_sun_direct', 'ao'], pattern='<name>_<table|room>.exr'))
    json.dump(J, open(BUILD + '/light_mix.json', 'w'), indent=1); print('light_mix.json')

def job_check():
    """1. analytic window shadow against the baked direct sun; 2. the room lit by nothing but the lightmaps"""
    import cv2
    J = json.load(open(BUILD + '/window_gobo.json')); U = json.load(open(BUILD + '/shop_uv1.json')); x0, y0, du, dv = U['table']['plate:s']; N = U['size']; c = read_exr(BUILD + '/lm_sun_direct_table.exr'); d = c['R'] if 'R' in c else c['RGB'][..., 0]
    X, Y = np.meshgrid(np.linspace(-.93, .93, 500), np.linspace(-.385, .385, 210)); px = x0 + (X + S.TOP_L / 2 + .005) * du; py = N - (y0 + (Y + S.TOP_D / 2 + S.TOP_T + .004) * dv); b = cv2.remap(d, (px - .5).astype(np.float32), (py - .5).astype(np.float32), cv2.INTER_LINEAR)
    D = S.SUN_D; t = (J['plane_y'] - Y) / D[1]; qx, qz = X + D[0] * t, S.TOP_Z + D[2] * t; dist = np.abs(t); w = 2 * math.tan(math.radians(.8)) * dist; wx, wz = w * math.hypot(D[0], D[1]) / abs(D[1]), w * math.hypot(D[2], D[1]) / abs(D[1]); m = np.zeros_like(X)
    ss = lambda e, v, k: S.smooth(-.5, .5, (v - e) / k)
    for p in J['panes_effective']: m += ss(p['x'][0], qx, wx) * ss(-p['x'][1], -qx, wx) * ss(p['z'][0], qz, wz) * ss(-p['z'][1], -qz, wz)
    a = m * MIX['sun'][0] * -D[2] / math.pi; print('window shadow: rms', np.sqrt(np.mean((a - b) ** 2)) / a.max(), 'mean signed', np.mean(a - b) / a.max(), 'peak analytic', a.max(), 'baked', np.percentile(b, 99)); cv2.imwrite(TMP + '/gobo_check.png', np.clip(np.vstack([a[::-1], b[::-1], .5 * a.max() + (a - b)[::-1]]) / a.max() * 255, 0, 255).astype(np.uint8))
    bpy, sc = open_scene(False); sc.cycles.max_bounces = 0
    for a_, obs in ATL.items():
        ims = [bpy.data.images.load(f'{BUILD}/{n}_{a_}.exr') for n in ('lm_sun_indirect', 'lm_sky', 'lm_front', 'lm_sun_direct')]
        for o in obs:
            mt = bpy.data.objects[o].active_material; nt = mt.node_tree; b_ = nt.nodes['Principled BSDF']; col = b_.inputs['Base Color'].links[0].from_socket; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV1'; add = None
            for im in ims:
                im.colorspace_settings.name = 'Non-Color'; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; nt.links.new(uv.outputs[0], tx.inputs[0])
                if add is None: add = tx.outputs[0]
                else: v = nt.nodes.new('ShaderNodeVectorMath'); nt.links.new(add, v.inputs[0]); nt.links.new(tx.outputs[0], v.inputs[1]); add = v.outputs[0]
            v = nt.nodes.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY'; nt.links.new(add, v.inputs[0]); nt.links.new(col, v.inputs[1]); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(v.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0])
    for n in ('wide', 'window', 'portrait'):
        sc.camera = bpy.data.objects['cam_' + n]; sc.camera.data.dof.use_dof = False; sc.render.resolution_x, sc.render.resolution_y = 1200, 900; sc.cycles.samples = 8; sc.render.use_compositing = False; s = sc.render.image_settings; s.media_type = 'IMAGE'; s.file_format = 'PNG'; sc.render.filepath = f'{TMP}/lmcheck_{n}.png'; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    j = sys.argv[1] if len(sys.argv) > 1 else 'all'; a = sys.argv[2:]
    if j in ('bake', 'all'): job_bake(which=a or None)
    if j in ('probes', 'all'): job_probes()
    if j in ('view', 'all'): job_view()
    if j == 'preview': job_view(tuple(x for x in a if not x[0].isdigit()) or ('portrait', 'wide', 'macro'), scale=float(([x for x in a if x[0].isdigit()] or ['.4'])[0]), spp=32, tag='_pre')
    if j in ('mixjson', 'all'): job_mixjson()
    if j in ('check', 'all'): job_check()
    if j == 'retone': job_retone('_pre' if a else '')
