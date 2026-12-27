"""pack_flower - Blender -> GLB for one bloom: patches, petal nets with shape keys (bloom states) and soft-light data.
usage: pack_flower.py <species> bloom.npz transfer.npz out.glb [sepals.npz]
Nets are exported as real meshes: base = bud, shape keys q1..qn = opening. _ID restores the order after compression.
"""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, petalnet as pn, patches

def mesh(name, V, F=None, keys=(), attrs=None, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([], [], [])
    F = np.zeros((0, 3), int) if F is None else F
    me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel())
    if len(F):
        me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, F.shape[1], dtype=np.int32))
    me.update()
    for k, a in (attrs or {}).items():
        a = np.asarray(a, np.float32); t = {1: 'FLOAT', 2: 'FLOAT2', 3: 'FLOAT_VECTOR', 4: 'FLOAT_COLOR'}[1 if a.ndim == 1 else a.shape[1]]
        at = me.attributes.new(k, t, 'POINT'); at.data.foreach_set('value' if t == 'FLOAT' else 'color' if t == 'FLOAT_COLOR' else 'vector', a.ravel())
    if uv is not None and len(F):
        l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if len(keys):
        o.shape_key_add(name='q0')
        for i, K in enumerate(keys): o.shape_key_add(name='q%d' % (i+1)).data.foreach_set('co', np.asarray(K, np.float32).ravel())
    return o

def add_net(name, z, shape, res, half):
    S, P, NV, NU = z['net'].shape[:4]; N = z['net'].reshape(S, -1, 3); id = np.arange(P*NV*NU).reshape(P, NV, NU)
    F = np.stack([id[:, :-1, :-1], id[:, :-1, 1:], id[:, 1:, 1:], id[:, 1:, :-1]], -1).reshape(-1, 4)       # control cage, handy to look at in Blender
    o = mesh(name, N[0], F, N[1:], dict(_id=np.arange(len(N[0]))))
    o['net'] = json.dumps(dict(S=S, P=P, NV=NV, NU=NU, half=half, variant=[int(v) for v in z['variant']], tone=np.round(z['tone'], 4).ravel().tolist() if 'tone' in z else [1]*(3*P)))
    for k in sorted(set(int(v) for v in z['variant'])):
        s = patches.shell(shape, k, *res[k], core=half)
        pos = np.c_[s['flat']*shape.tile, s['h']*half]
        mesh('%s_patch%d' % (name, k), pos, s['index'].reshape(-1, 3), (), dict(_dom=s['dom'], _lit=s['lit'], _h=s['h']), s['uv'])

if __name__ == '__main__':
    sp, bloom, tr, out = sys.argv[1:5]; bpy.ops.wm.read_factory_settings(use_empty=True)
    add_net('petals', np.load(bloom), pn.ROSE, {0: (35, 37), 1: (35, 37), 2: (35, 37), 3: (33, 33)}, .17e-3)
    if len(sys.argv) > 5:
        from rose_sepal_shape import ROSE_SEPAL
        add_net('sepals', np.load(sys.argv[5]), ROSE_SEPAL, {0: (13, 33), 1: (13, 33)}, .22e-3)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=False, export_attributes=True, export_normals=False, export_morph=True, export_morph_normal=False,
                              export_extras=True, export_materials='NONE', export_animations=False, export_all_influences=False)
    print(os.path.getsize(out)/1e6, 'MB')
