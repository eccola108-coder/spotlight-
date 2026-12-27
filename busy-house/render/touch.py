"""python3 touch.py room…  — does a thing or a paw go into a head or a body? prints how deep (in cm of the picture's world x 100) at four moments"""
import sys, gc; from scenes import *; from mathutils.bvhtree import BVHTree
def world_mesh(o):
    n = len(o.data.vertices); v = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); M_ = np.array(o.matrix_world); return v @ M_[:3, :3].T + M_[:3, 3]
def tree(o): o.data.calc_loop_triangles(); return BVHTree.FromPolygons([tuple(p) for p in world_mesh(o)], [tuple(t.vertices) for t in o.data.loop_triangles])
def chain_(n): 
    while n: yield n; n = n.parent
def tone(o):
    a = o.data.attributes.get('col') or (o.data.color_attributes[0] if len(o.data.color_attributes) else None)
    if not a: return '-'
    c = np.empty(len(a.data) * 4, np.float32); a.data.foreach_get('color', c); c = c.reshape(-1, 4)[:, :3].mean(0); return '#' + ''.join('%02x' % int(255 * min(1, max(0, x)) ** .4545) for x in c)
for r in sys.argv[1:]:
    clean(); Node.ALL.clear(); RNG.bit_generator.state = np.random.default_rng(7).bit_generator.state; pose = S[r](); cells = {n: c.cell_contents for n, c in zip(pose.__code__.co_freevars, pose.__closure__ or ()) if True}
    bs = [o for o in gc.get_objects() if isinstance(o, Biped) and o.root in Node.ALL]; rep = {}
    names = {}
    for k, v in cells.items():
        for i, n in enumerate(v if isinstance(v, (list, tuple)) else v.values() if isinstance(v, dict) else [v]):
            if isinstance(n, Node): names[n] = k + (str(i) if not isinstance(v, Node) else '')
    for t in (0, .25, .5, .8):
        pose(t); place_all(); bpy.context.view_layer.update()
        if bs: who = [(b.root, {'head': b.head.obs[0], 'body': b.body.obs[2 if b.o['top'] else 0]}, [b.F_['L'], b.F_['R'], b.U['L'], b.U['R']]) for b in bs]
        else: B, hd = cells.get('B') or cells.get('b'), cells.get('hd') or cells.get('h'); who = [(B, {'head': hd.obs[0], 'body': B.obs[0]}, list(cells['wg'].values()) if isinstance(cells.get('wg'), dict) else [])] if B and hd else []
        for b, X, arms in who:
            T_ = {k: tree(o) for k, o in X.items()}
            for n in Node.ALL:
                C_ = list(chain_(n)); arm = n in arms
                if b in C_ and not arm and not any(a in C_ for a in arms): continue
                for o in n.obs:
                    if o.type != 'MESH' or not o.get('act') or 'fur' in o.name: continue
                    v = world_mesh(o); v = v[::max(1, len(v) // 1500)]
                    for k, tr in T_.items():
                        if arm and (k == 'body' ): continue
                        deep = 0; q = 0
                        for p in v:
                            loc, nrm, _, d = tr.find_nearest(p, .25)
                            if loc is not None and (Vector(p) - loc).dot(nrm) < 0: deep = max(deep, d); q += 1
                        if deep > .012: 
                            nm = ('arm ' + str(arms.index(n))) if arm else names.get(n) or next((names[c] for c in C_ if c in names), '?'); key = (nm, tone(o), k); a = rep.setdefault(key, [0, 0]); a[0] = max(a[0], deep); a[1] = max(a[1], q / len(v))
    print('==', r, ' '.join(sorted(f'{nm}{c}>{k}:{d * 100:.1f}cm/{int(q * 100)}%' for (nm, c, k), (d, q) in rep.items())) or 'clean', flush=True)
