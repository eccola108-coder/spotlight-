"""render_rose - the reference picture of the hero rose in Cycles, same nets, maps and optics as in the browser.
usage: render_rose.py <view portrait|macro> <q> <out.png> [samples] [width] [height]
"""
import sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, petalnet as pn, patches
from pack_flower import mesh
B = '/home/user/of-work/build/'
VIEWS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'views.json')))

def tex(nt, path, data=False):
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.interpolation = 'Cubic'
    if data: n.image.colorspace_settings.name = 'Non-Color'
    return n

def petal_material(name='petal', pre='rose_petal'):
    m = bpy.data.materials.new(name); nt = m.node_tree if m.node_tree else (setattr(m, 'use_nodes', True) or m.node_tree); N, L = nt.nodes, nt.links; N.clear()
    def math_(op, a, b=None, c=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    def vmath(op, a, b):
        n = N.new('ShaderNodeVectorMath'); n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (tuple, list)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    side = N.new('ShaderNodeAttribute'); side.attribute_name = 'side'; tone = N.new('ShaderNodeAttribute'); tone.attribute_name = 'tone'
    f, b, nm, orm = tex(nt, B+f'tex/{pre}_front.png'), tex(nt, B+f'tex/{pre}_back.png'), tex(nt, B+f'tex/{pre}_normal.png', 1), tex(nt, B+f'tex/{pre}_orm.png', 1)
    isf = math_('GREATER_THAN', side.outputs['Fac'], 0.)
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(isf, mx.inputs['Factor']); L.new(b.outputs[0], mx.inputs[6]); L.new(f.outputs[0], mx.inputs[7])
    alb = vmath('MULTIPLY', mx.outputs[2], tone.outputs['Vector'])
    s = N.new('ShaderNodeSeparateColor'); L.new(orm.outputs[0], s.inputs[0])
    # relief + tiling detail, inverted on the back face
    det = tex(nt, B+'tex/petal_detail_normal.png', 1); uv = N.new('ShaderNodeUVMap'); sc = vmath('SCALE', uv.outputs[0], (0, 0, 0)); sc.node.inputs['Scale'].default_value = 2*50/6; L.new(sc, det.inputs[0])
    d = vmath('ADD', vmath('SUBTRACT', nm.outputs[0], (.5, .5, 1.)), vmath('MULTIPLY', vmath('SUBTRACT', det.outputs[0], (.5, .5, 1.)), (.5, .5, 0)))
    sg = N.new('ShaderNodeCombineXYZ'); k = math_('SUBTRACT', math_('MULTIPLY', isf, 2.), 1.); L.new(k, sg.inputs[0]); L.new(k, sg.inputs[1]); sg.inputs[2].default_value = 0
    nn = N.new('ShaderNodeNormalMap'); nn.uv_map = 'UVMap'; L.new(vmath('ADD', vmath('MULTIPLY', d, sg.outputs[0]), (.5, .5, 1.)), nn.inputs['Color'])
    dif = N.new('ShaderNodeBsdfDiffuse'); L.new(vmath('MULTIPLY', alb, (.82, .82, .82)), dif.inputs[0]); L.new(nn.outputs[0], dif.inputs['Normal'])
    # light through the petal: tint, thinner = brighter
    tr = N.new('ShaderNodeBsdfTranslucent'); th = math_('MULTIPLY_ADD', s.outputs[2], -.80, 1.25)
    t0 = vmath('ADD', vmath('MULTIPLY', alb, (.75/.80, .75/.51, .75/.49)), (.25, .25, .25)); t1 = vmath('MULTIPLY', t0, (.36, .165, .15)); t2 = vmath('SCALE', t1, (0, 0, 0)); L.new(th, t2.node.inputs['Scale'])
    L.new(t2, tr.inputs[0]); L.new(nn.outputs[0], tr.inputs['Normal'])
    add = N.new('ShaderNodeAddShader'); L.new(dif.outputs[0], add.inputs[0]); L.new(tr.outputs[0], add.inputs[1])
    gl = N.new('ShaderNodeBsdfAnisotropic'); L.new(s.outputs[1], gl.inputs['Roughness']); L.new(nn.outputs[0], gl.inputs['Normal'])
    fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.42; L.new(nn.outputs[0], fr.inputs['Normal'])
    ms = N.new('ShaderNodeMixShader'); L.new(math_('MULTIPLY', fr.outputs[0], .55), ms.inputs[0]); L.new(add.outputs[0], ms.inputs[1]); L.new(gl.outputs[0], ms.inputs[2])
    sh = N.new('ShaderNodeBsdfSheen'); sh.inputs['Color'].default_value = (.16, .10, .10, 1); sh.inputs['Roughness'].default_value = .45; L.new(nn.outputs[0], sh.inputs['Normal'])
    a2 = N.new('ShaderNodeAddShader'); L.new(ms.outputs[0], a2.inputs[0]); L.new(sh.outputs[0], a2.inputs[1])
    o = N.new('ShaderNodeOutputMaterial'); L.new(a2.outputs[0], o.inputs[0]); return m

def state(net, q):
    S = len(net); g = q*(S-1); i = min(S-2, int(g)); t = g-i; b, c = net[i], net[i+1]; a = net[i-1] if i else 2*b-c; d = net[i+2] if i < S-2 else 2*c-b
    return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)

def petals_object(z, shape, q, mat, half=.17e-3, res=(64, 80), tile=lambda k: (k % 2*.5, .5-(k//2)*.5, .5, .5), name='petals'):
    net = state(z['net'].astype(float), q); V, F, U, SD, TN, o = [], [], [], [], [], 0; sh = {}
    for p, k in enumerate(z['variant']):
        k = int(k); s = sh.setdefault(k, patches.shell(shape, k, *res, core=half)); P, n = pn.eval_net(net[p], s['dom'][:, 0], s['dom'][:, 1], True)
        V.append(P+n*(s['h']*half)[:, None]); F.append(s['index'].reshape(-1, 3).astype(int)+o); x, y, w, h = tile(k); U.append(s['uv']*[w, h]+[x, y]); SD.append(np.sign(s['h'])); TN.append(np.tile(z['tone'][p] if 'tone' in z else np.ones(3), (len(P), 1))); o += len(P)
    ob = mesh(name, np.concatenate(V), np.concatenate(F), (), dict(side=np.concatenate(SD), tone=np.concatenate(TN)), np.concatenate(U)); ob.data.materials.append(mat); ob.data.shade_smooth(); return ob

def camera(name, v, w, h):
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); from mathutils import Vector
    o.location = v['pos']; o.rotation_euler = (Vector(v['target'])-Vector(v['pos'])).to_track_quat('-Z', 'Y').to_euler()
    c.lens = v['lens']; c.sensor_fit = 'VERTICAL'; c.sensor_height = 27; c.clip_start = .01; c.shift_x = v.get('shift', [0, 0])[0]*w/max(w, h); c.shift_y = v.get('shift', [0, 0])[1]*h/max(w, h)
    c.dof.use_dof = True; c.dof.aperture_fstop = v['fstop']; c.dof.focus_distance = v['focus']; return o

def leaf_material():
    """static green and sepals: same optics as the browser's 'plant' material"""
    m = bpy.data.materials.new('leaf'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear()
    def mul(a, b):
        n = N.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY'; L.new(a, n.inputs[0]); n.inputs[1].default_value = b if isinstance(b, (tuple, list)) else (0, 0, 0)
        if not isinstance(b, (tuple, list)): L.new(b, n.inputs[1])
        return n.outputs[0]
    P = B+'tex/rose_leaf_'; f, b, nm, orm = tex(nt, P+'front.png'), tex(nt, P+'back.png'), tex(nt, P+'normal.png', 1), tex(nt, P+'orm.png', 1)
    at = N.new('ShaderNodeAttribute'); at.attribute_name = '_side'; g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; L.new(at.outputs['Fac'], g.inputs[0]); g.inputs[1].default_value = 0
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(g.outputs[0], mx.inputs['Factor']); L.new(b.outputs[0], mx.inputs[6]); L.new(f.outputs[0], mx.inputs[7])
    ti = N.new('ShaderNodeAttribute'); ti.attribute_name = '_tint'; alb = mul(mx.outputs[2], ti.outputs['Vector'])
    s = N.new('ShaderNodeSeparateColor'); L.new(orm.outputs[0], s.inputs[0]); nn = N.new('ShaderNodeNormalMap'); L.new(nm.outputs[0], nn.inputs['Color'])
    p = N.new('ShaderNodeBsdfPrincipled'); L.new(alb, p.inputs['Base Color']); L.new(s.outputs[1], p.inputs['Roughness']); L.new(nn.outputs[0], p.inputs['Normal'])
    p.inputs['Coat Weight'].default_value = .22; p.inputs['Coat Roughness'].default_value = .42; p.inputs['Specular IOR Level'].default_value = .4
    t = N.new('ShaderNodeBsdfTranslucent'); iv = N.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L.new(s.outputs[2], iv.inputs[1])
    c = N.new('ShaderNodeCombineXYZ'); [L.new(iv.outputs[0], c.inputs[i]) for i in range(3)]; L.new(mul(mul(mul(mul(f.outputs[0], (.62*1.6, .68*1.6, .32*1.6)), c.outputs[0]), c.outputs[0]), ti.outputs['Vector']), t.inputs[0])
    a = N.new('ShaderNodeAddShader'); L.new(p.outputs[0], a.inputs[0]); L.new(t.outputs[0], a.inputs[1]); o = N.new('ShaderNodeOutputMaterial'); L.new(a.outputs[0], o.inputs[0]); return m

if __name__ == '__main__':
    view, q, out = sys.argv[1], float(sys.argv[2]), os.path.abspath(sys.argv[3]); smp, w, h = (int(sys.argv[i]) if len(sys.argv) > i else d for i, d in ((4, 128), (5, 1200), (6, 900)))
    bpy.ops.wm.open_mainfile(filepath=B+'shop_shell.blend'); S = bpy.context.scene
    for o in list(S.objects):                             # stand-ins of the room
        if o.name.lower().startswith(('scale', 'dummy', 'probe', 'grey')): bpy.data.objects.remove(o)
    from mathutils import Matrix, Euler
    b = VIEWS['bloom']; y2b = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); T = Euler((math.radians(b['tiltX']), 0, math.radians(b['tiltY'])), 'ZYX').to_matrix().to_4x4()
    yaw = Matrix.Rotation(math.radians(b.get('yaw', 0)), 4, 'Z')
    M = Matrix.Translation(b['pos'])@yaw@y2b@T@y2b.inverted()          # three's XYZ euler (y up) expressed in Blender axes
    pm = petal_material(); objs = [petals_object(dict(np.load(B+'rose_bloom_1.npz')), pn.ROSE, q, pm)]
    from rose_sepal_shape import ROSE_SEPAL
    R = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'rose_atlas.json')))['sepals']; lm = leaf_material()
    sp = petals_object(dict(np.load(B+'rose_sepals.npz')), ROSE_SEPAL, q, lm, half=.22e-3, res=(40, 90), tile=lambda k: (R[k][0], 1-R[k][1]-R[k][3], R[k][2], R[k][3]), name='sepals')
    for n in ('_side', '_tint'):
        a = sp.data.attributes.new(n, 'FLOAT' if n == '_side' else 'FLOAT_VECTOR', 'POINT'); src = np.empty(len(sp.data.vertices), np.float32); sp.data.attributes['side'].data.foreach_get('value', src)
        a.data.foreach_set('value' if n == '_side' else 'vector', src if n == '_side' else np.ones(3*len(src), np.float32))
    objs.append(sp); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=B+'rose_green.glb')
    for o in set(bpy.data.objects)-before:
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(lm); objs.append(o)
    for o in objs: o.parent = None; o.matrix_world = M@(o.matrix_basis if o.name.startswith(('petal', 'sepal')) else Matrix.Identity(4))
    S.camera = camera('cam_'+view, VIEWS[view], w, h)
    S.render.engine = 'CYCLES'; c = S.cycles; c.samples = smp; c.use_denoising = True; c.max_bounces = 14; c.diffuse_bounces = 10; c.transmission_bounces = 10; c.sample_clamp_indirect = 6
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100; S.render.threads_mode = 'FIXED'; S.render.threads = int(os.environ.get('THREADS', 3)); S.render.filepath = out
    if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'])
    bpy.ops.render.render(write_still=True)
