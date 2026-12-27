"""Renders 256 flat emissive colours with Blender (Cycles, view transform AgX) as the reference for post.js.
  /home/user/of-work/venv/bin/python web/test/agx_blender.py out.json
Three looks: None, AgX - Medium High Contrast (contrast 1.2), AgX - Medium Low Contrast (0.9, saturation 1.05)."""
import sys, json, os, tempfile, numpy as np, bpy, cv2
rng = np.random.default_rng(7); N = 16; P = 12
grey = .18*2.**np.linspace(-9, 6.5, 40)
cols = [[g]*3 for g in grey]
base = [[.70, .39, .38], [.84, .79, .67], [.48, .24, .093], [.27, .35, .25], [.46, .03, .024], [.58, .37, .107], [.05, .036, .085], [.12, .25, .05]]
cols += [[c*2.**e for c in b] for b in base for e in (-4, -2, -1, 0, 1, 2, 3, 4)]
while len(cols) < N*N: cols.append(list(rng.random(3)**2.2*2.**rng.uniform(-5, 4)))
cols = np.array(cols)
s = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
im = bpy.data.images.new('c', N, N, float_buffer=True, is_data=False); im.colorspace_settings.name = 'Linear Rec.709'
im.pixels.foreach_set(np.c_[cols, np.ones(N*N)].astype(np.float32).ravel())
bpy.ops.mesh.primitive_plane_add(size=1); pl = bpy.context.object
m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
i, e, o = (t.nodes.new(n) for n in ('ShaderNodeTexImage', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
i.image = im; i.interpolation = 'Closest'; t.links.new(i.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); pl.data.materials.append(m)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; co = bpy.data.objects.new('c', c); co.location.z = 1; s.collection.objects.link(co); s.camera = co
s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 2
s.render.resolution_x = s.render.resolution_y = N*P; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; s.render.dither_intensity = 0
s.view_settings.view_transform = 'AgX'; out = dict(n=N, colors=cols.tolist(), looks={})
for look, par in {'None': (1, 1), 'AgX - Medium High Contrast': (1.2, 1), 'AgX - Medium Low Contrast': (.9, 1.05)}.items():
    s.view_settings.look = look; f = os.path.join(tempfile.mkdtemp(), 'a.png'); s.render.filepath = f; bpy.ops.render.render(write_still=True)
    a = cv2.imread(f, cv2.IMREAD_UNCHANGED)[::-1, :, 2::-1][P//2::P, P//2::P].reshape(-1, 3)/65535*255
    out['looks'][look] = dict(contrast=par[0], saturation=par[1], srgb=a.tolist())
json.dump(out, open(sys.argv[1], 'w'))
