"""Materials, light, camera, rendering."""
import bpy, math, numpy as np
from clay import lin, A
_m = {}
def mat(name, col=None, rough=.5, sss=0, sheen=0, coat=0, bump=None, spec=.5, trans=0, emit=0, metal=0, ior=1.45, sssr=(1, .32, .16), scale=.012, alpha=None):
    if name in _m: return _m[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    if col is None: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; L.new(a.outputs['Color'], I['Base Color']); src = a.outputs['Color']
    else: I['Base Color'].default_value = (*(lin(col) if isinstance(col, str) else col), 1); src = None
    I['Roughness'].default_value = rough; I['Specular IOR Level'].default_value = spec; I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = sssr; I['Subsurface Scale'].default_value = scale; I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .45; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .06; I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior; I['Metallic'].default_value = metal
    if emit: I['Emission Strength'].default_value = emit; (L.new(src, I['Emission Color']) if src else setattr(I['Emission Color'], 'default_value', (*lin(col), 1)))
    if bump:
        kind, sc, st = bump[:3]; t = N.new('ShaderNodeTexCoord'); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = st; bp.inputs['Distance'].default_value = bump[3] if len(bump) > 3 else .001
        if kind == 'noise': x = N.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = 3; out = x.outputs[0]
        else:                                                      # knit / weave: two waves
            x = N.new('ShaderNodeTexWave'); x.inputs['Scale'].default_value = sc; x.bands_direction = 'X'; x.inputs['Distortion'].default_value = .6; y = N.new('ShaderNodeTexWave'); y.inputs['Scale'].default_value = sc * (.7 if kind == 'knit' else 1); y.bands_direction = 'Z'; y.inputs['Distortion'].default_value = .6; L.new(t.outputs['Object'], y.inputs['Vector']); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(x.outputs[1], mu.inputs[0]); L.new(y.outputs[1], mu.inputs[1]); out = mu.outputs[0]
        L.new(t.outputs['Object'], x.inputs['Vector']); L.new(out, bp.inputs['Height']); L.new(bp.outputs['Normal'], I['Normal'])
    _m[name] = m; return m
def hairmat(name, col, dark, rough=.42):
    """hair colour runs from the dark root to the light tip, every strand a little different"""
    if name in _m: return _m[name]
    m = mat(name, col, rough=rough, sheen=.25, spec=.45); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); i = N.new('ShaderNodeHairInfo'); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*lin(dark), 1); r.color_ramp.elements[1].color = (*lin(col), 1); r.color_ramp.elements[0].position = .12; r.color_ramp.elements[1].position = .72
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .62; L.new(i.outputs['Intercept'], ad.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .42; L.new(i.outputs['Random'], mu.inputs[0]); L.new(mu.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], r.inputs['Fac']); L.new(r.outputs['Color'], b.inputs['Base Color']); return m
def area(loc, at, size, power, col='#ffffff'):
    from mathutils import Vector
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = power; l.color = lin(col); o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def reset(world='#e9e2da', k=.5):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*lin(world), 1); b.inputs[1].default_value = k; return s
def camera(eye, look, fov, shift=(0, 0), fstop=0, focus=None):
    from mathutils import Vector
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.shift_x, c.shift_y = shift; o = bpy.data.objects.new('c', c); o.location = eye; o.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); s.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus) - Vector(eye)).length
    return o
def render(file, w, h, n=64, threads=4, exposure=0, crop=None, look='AgX - High Contrast', view='AgX'):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = n; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = .5
    s.render.threads_mode = 'FIXED'; s.render.threads = threads; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = view; s.view_settings.look = look if view == 'AgX' else 'None'; s.view_settings.exposure = exposure; s.render.image_settings.file_format = 'PNG'; s.render.filepath = file
    if crop: s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = crop[0], crop[2], 1 - crop[3], 1 - crop[1]
    bpy.ops.render.render(write_still=True)
