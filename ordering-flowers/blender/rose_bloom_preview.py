"""Cycles preview of the rose petals:  python rose_bloom_preview.py <npz> <out prefix> <views,comma> [px] [samples] [q]
views: top, hero, side, heart, seq (five states side by side in the hero view)"""
import sys, os, math, numpy as np, bpy
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from petalnet import ROSE, eval_net
from scipy.spatial import cKDTree
def catw(q, S):
    x = min(max(q, 0), 1)*(S-1); i = min(int(x), S-2); f = x-i; w = np.zeros(S)
    for j, c in enumerate((-.5*f**3+f*f-.5*f, 1.5*f**3-2.5*f*f+1, -1.5*f**3+2*f*f+.5*f, .5*f**3-.5*f*f)): w[min(max(i-1+j, 0), S-1)] += c
    return w
def sst(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def solid(nu, nv):
    """faces of a closed two-sided patch: vertices = upper grid, then lower grid"""
    g = np.arange(nu*nv).reshape(nv, nu); m = nu*nv; f = []
    a, b, c, d = g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]
    f += [np.stack([a, b, c, d], -1).reshape(-1, 4), np.stack([a, d, c, b], -1).reshape(-1, 4)+m]
    rim = np.r_[g[0], g[1:, -1], g[-1, -2::-1], g[-2:0:-1, 0]]; r2 = np.roll(rim, -1)
    f.append(np.stack([rim, rim+m, r2+m, r2], -1)); return np.concatenate(f)
def half_h(k, G):
    d = cKDTree(ROSE.outline(k, 1400)).query(G.reshape(-1, 2))[0]*50; Y = G[..., 1].ravel()
    h = .30+(.17-.30)*sst(Y, .02, .22); e = sst(d, 0, 1.5); e = np.where(Y < .1, np.maximum(e, 1-sst(Y, 0, .1)), e); return (.05+(h-.05)*e)*1e-3
def material():
    m = bpy.data.materials.new('petal'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; N.clear()
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'col'; out = N.new('ShaderNodeOutputMaterial')
    tr_c = N.new('ShaderNodeAttribute'); tr_c.attribute_name = 'tcol'
    pb = N.new('ShaderNodeBsdfPrincipled'); pb.inputs['Roughness'].default_value = .52; pb.inputs['Specular IOR Level'].default_value = .28
    if 'Sheen Weight' in pb.inputs: pb.inputs['Sheen Weight'].default_value = .12; pb.inputs['Sheen Roughness'].default_value = .45
    tl = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .42
    bmp = N.new('ShaderNodeBump'); noi = N.new('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = 900; noi.inputs['Detail'].default_value = 3
    bmp.inputs['Strength'].default_value = .10; bmp.inputs['Distance'].default_value = .0004; L.new(noi.outputs[0], bmp.inputs['Height'])
    L.new(bmp.outputs[0], pb.inputs['Normal'])
    L.new(at.outputs['Color'], pb.inputs['Base Color']); L.new(tr_c.outputs['Color'], tl.inputs['Color'])
    L.new(pb.outputs[0], mx.inputs[1]); L.new(tl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); return m
def colours(k, G, tone):
    d = cKDTree(ROSE.outline(k, 1400)).query(G.reshape(-1, 2))[0]*50; Y = G[..., 1].ravel()
    base = np.array([.90, .80, .52]); mid = np.array([.88, .655, .625]); rim = np.array([.83, .43, .47])
    c = base+(mid-base)*sst(Y, .05, .5)[:, None]; e = np.exp(-d/2.2)*sst(Y, .3, .6); c = c+(rim-c)*(.75*e)[:, None]
    c = c*tone; t = np.clip(np.stack([c[:, 0]**.6, c[:, 1]**1.15*.92, c[:, 2]**1.35*.90], 1), 0, 1)
    return np.clip(c, 0, 1), t
def bloom_object(D, q, mat, nu=57, nv=65, name='rose'):
    net = np.tensordot(catw(q, len(D['net'])), D['net'].astype(float), 1); V = []; F = []; C = []; T = []; f0 = solid(nu, nv); off = 0
    for p in range(len(net)):
        k = int(D['variant'][p]); G = ROSE.patch_grid(k, nu, nv); a, b = ROSE.to_domain(G[..., 0].ravel(), G[..., 1].ravel())
        X, n = eval_net(net[p], a, b, True); h = half_h(k, G)[:, None]; c, t = colours(k, G, D['tone'][p])
        V += [X+n*h, X-n*h]; F.append(f0+off); off += 2*nu*nv; C += [c, c*1.0]; T += [t, t]
    V = np.concatenate(V); F = np.concatenate(F); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.polygons.add(len(F)); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    for nm, arr in (('col', C), ('tcol', T)):
        at = me.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.concatenate(arr), np.ones(len(V))].astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); me.materials.append(mat); bpy.context.collection.objects.link(ob); return ob
def scene(px, spp, asp=1.):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
    cy.device = 'CPU'; cy.samples = spp; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 10; cy.diffuse_bounces = 6; cy.transmission_bounces = 8
    cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; sc.render.resolution_x = int(px*asp); sc.render.resolution_y = px
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.15
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .80, .78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    def area(loc, size, e, col):
        l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o)
        o.location = loc; o.rotation_euler = (Vector((0, 0, .02))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-.62, .42, .52), (.36, .50), 13, (1, .93, .84)); area((.7, -.6, .35), (.9, .9), 3.2, (.88, .93, 1))
    return sc
def camera(sc, elev, dist, tgt, lens=85, az=-90):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.sensor_width = 36; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
    e, a = math.radians(elev), math.radians(az); d = Vector((math.cos(e)*math.cos(a), math.cos(e)*math.sin(a), math.sin(e)))
    o.location = Vector(tgt)+d*dist; o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); return o
def run(npz, pre, views, px=600, spp=32, q=1.):
    D = dict(np.load(npz))
    for v in views:
        sc = scene(px, spp, 2.6 if v == 'seq' else 1.); mat = material(); tilt = Matrix.Rotation(math.radians(20), 4, 'X')
        # a background card, warm grey
        if v == 'seq':
            for i, qq in enumerate((0, .25, .5, .75, 1.)):
                ob = bloom_object(D, qq, mat, 41, 47); ob.matrix_world = Matrix.Translation(((i-2)*.093, 0, 0))@tilt
            camera(sc, 32, 1.25, (0, 0, .014), 100)
        else:
            ob = bloom_object(D, q, mat)
            if v == 'hero': ob.matrix_world = tilt; camera(sc, 34, .42, (0, -.004, .015), 158)
            if v == 'top': camera(sc, 89.9, .42, (0, 0, .02), 158)
            if v == 'side': camera(sc, 2, .42, (0, 0, .018), 158)
            if v == 'heart': ob.matrix_world = tilt; camera(sc, 52, .30, (0, -.010, .030), 200)
            if v == 'low': camera(sc, -35, .42, (0, 0, .012), 125)
        sc.render.filepath = f'{pre}_{v}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    a = sys.argv; run(a[1], a[2], a[3].split(','), int(a[4]) if len(a) > 4 else 600, int(a[5]) if len(a) > 5 else 32, float(a[6]) if len(a) > 6 else 1.)
