"""Bakes the light of a place. Steps (each one is its own process, the lights can run side by side):
  python bake.py geo <square|room|park|tower> <work>                      model -> work/geo.npz (with light map coordinates)
  python bake.py trim <square|park|tower> <work>                         triangles that can never be seen -> work/drop.npy
  python bake.py light <square|room|park|tower> <work> <sky|moon|lamp|town|fill|key|fire|bulb> [samples] [threads]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ctypes, glob, json, importlib
mod = importlib.import_module(sys.argv[2]); RES = int(os.environ.get('LM', 1536)); W = sys.argv[3]; ISL = getattr(mod, 'ISL', dict(floor=(0, 1), rug=(0, 1), back=(0, 2), wains=(0, 2), sideL=(1, 2), sideR=(1, 2), wL=(1, 2), wR=(1, 2))); T0 = time.time(); say = lambda *a: print(f'[{time.time()-T0:.0f}s]', *a, flush=True)

def weld(*cols):
    a = np.concatenate([np.round(c.reshape(len(c), -1)*q).astype('i8') for c, q in cols], 1); _, i, inv = np.unique(a, axis=0, return_index=True, return_inverse=True); return i, inv.ravel()

def islands(uv, vid):
    """faces that share a corner (same vertex, same uv) belong together"""
    n = len(uv)//3; _, key = weld((vid.astype('f8'), 1), (uv.astype('f8'), 1e5)); p = np.arange(key.max()+1)
    f = key.reshape(-1, 3)
    while True:                                                              # labels run down to the smallest one
        m = p[f].min(1); q = p.copy(); np.minimum.at(q, f.ravel(), np.repeat(m, 3)); q = q[q]
        if (q == p).all(): break
        p = q
    return np.unique(p[f[:, 0]], return_inverse=True)[1].ravel()

def pack(w, h, size, pad):
    """skyline packing, returns the largest scale that fits, and places"""
    order = np.argsort(-np.maximum(w, h))
    def go(s):
        sky = [(0, 0, size)]; out = np.zeros((len(w), 3), int)
        for i in order:
            a, b = int(np.ceil(w[i]*s))+pad, int(np.ceil(h[i]*s))+pad; best = None
            for rot, (rw, rh) in enumerate(((a, b), (b, a))):
                for k in range(len(sky)):
                    x = sky[k][0]
                    if x+rw > size: break
                    y = 0; j = k; left = rw
                    while left > 0: y = max(y, sky[j][1]); left -= sky[j][2]-(max(0, x-sky[j][0])); j += 1
                    if y+rh <= size and (best is None or (y+rh, x) < best[0]): best = ((y+rh, x), x, y, rw, rh, rot)
            if best is None: return None
            _, x, y, rw, rh, rot = best; out[i] = (x, y, rot); new = []
            for sx, sy, sw in sky:
                if sx+sw <= x or sx >= x+rw: new.append((sx, sy, sw)); continue
                if sx < x: new.append((sx, sy, x-sx))
                if sx+sw > x+rw: new.append((x+rw, sy, sx+sw-x-rw))
            new.append((x, y+rh, rw)); new.sort(); sky = []
            for q in new:
                if sky and sky[-1][1] == q[1]: sky[-1] = (sky[-1][0], q[1], sky[-1][2]+q[2])
                else: sky.append(q)
        return out
    lo, hi = 10, 260; res = None
    for _ in range(9):
        m = (lo+hi)/2; r = go(m)
        if r is None: hi = m
        else: lo, res = m, (m, r)
    return res

def make(name, co, no, uv, mat, idx, lm=None):
    """indexed arrays -> one object in Blender"""
    me = bpy.data.meshes.new(name); nt = len(idx)//3; me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel()); me.loops.add(len(idx)); me.loops.foreach_set('vertex_index', idx)
    me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(nt)*3); used = np.unique(mat); slot = np.zeros(used.max()+1, int); slot[used] = np.arange(len(used))
    byi = {m['i']: m for m in bpy.data.materials if 'i' in m}; [me.materials.append(byi[int(u)]) for u in used]; me.polygons.foreach_set('material_index', slot[mat[idx[::3]]]); me.polygons.foreach_set('use_smooth', np.ones(nt, bool))
    l = me.uv_layers.new(name='d'); l.data.foreach_set('uv', uv[idx].ravel())
    if lm is not None: l = me.uv_layers.new(name='lm'); l.data.foreach_set('uv', lm.ravel())
    me.update(); me.normals_split_custom_set(no[idx].tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def whole(idx): t = idx.reshape(-1, 3); return t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])].ravel()          # triangles that welding squeezed flat go away
def feeler(tree):
    rays = [(0, 0, 1)]+[(math.cos(a)*math.sin(t), math.sin(a)*math.sin(t), math.cos(t)) for t, m in ((.75, 6), (1.3, 6)) for a in np.arange(m)*6.2832/m]
    def hidden(p, n):
        n = Vector(n).normalized(); x = n.orthogonal().normalized(); y = n.cross(x); o = Vector(p)+n*.003
        for a, b, c in rays:
            if tree.ray_cast(o, x*a+y*b+n*c, 5)[0] is None: return 0
        return 1
    return hidden
def trim():
    """triangles that nobody can ever see (inside houses, between planks): work/drop.npy"""
    from mathutils.bvhtree import BVHTree
    g = np.load(f'{W}/geo.npz'); co, no = g['V_co'], g['V_no']; T = g['V_idx'].reshape(-1, 3); hidden = feeler(BVHTree.FromPolygons(np.vstack([co, g['S_co']]).tolist(), np.vstack([T, g['S_idx'].reshape(-1, 3)+len(co)]).tolist(), all_triangles=True)); near = co[T].mean(1); fn = np.cross(co[T[:, 1]]-co[T[:, 0]], co[T[:, 2]]-co[T[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True)+1e-12; fn *= np.sign((fn*no[T].mean(1)).sum(1, keepdims=True)); drop = np.zeros(len(T), bool)
    for i in np.where(near[:, 1] < 45)[0]:
        if hidden(near[i], fn[i]): p = co[T[i]]; drop[i] = all(hidden(near[i]*.25+q*.75, fn[i]) for q in p) and all(hidden((p[a]+p[(a+1) % 3])*.46+near[i]*.08, fn[i]) for a in range(3))
    np.save(f'{W}/drop.npy', drop); say('never seen:', int(drop.sum()), 'of', len(T))
def finer(g):
    """light is kept in the points: where both ends of a plank or a post are hidden inside something, points are added between them"""
    from mathutils.bvhtree import BVHTree
    co, no, uv, mat, tint = (g['V_'+k] for k in ('co', 'no', 'uv', 'mat', 'tint')); T = g['V_idx'].reshape(-1, 3); n0 = len(T); tree = BVHTree.FromPolygons(np.vstack([co, g['S_co']]).tolist(), np.vstack([T, g['S_idx'].reshape(-1, 3)+len(co)]).tolist(), all_triangles=True)
    hidden = feeler(tree); hid = np.full(len(co), -1, 'i1')
    for step in range(4):
        A = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); l = np.linalg.norm(co[A[:, 0]]-co[A[:, 1]], axis=1); far = co[A[:, 0], 1] > 45; A_ = A[(l > .14) & ~far]
        for i in np.unique(A_):
            if hid[i] < 0: hid[i] = hidden(co[i], no[i])
        h = hid[A] == 1; want = ~far & (((l > .2) & h.all(1)) | ((l > .5) & h.any(1)))
        for i in np.where(want)[0]: a, b = A[i]; want[i] = not hidden((co[a]+co[b])/2, no[a]+no[b])                                                       # only where the middle can be seen
        _, pid = weld((co, 1e4)); e = np.sort(pid[A], 1); k = e[:, 0].astype('i8')*(pid.max()+1)+e[:, 1]; want = np.isin(k, np.unique(k[want]))      # the same on both sides of an edge
        if not want.any(): break
        q = np.sort(A[want], 1); u, inv = np.unique(q, axis=0, return_inverse=True); M = np.full(len(A), -1); M[want] = inv.ravel()+len(co); a, b = u.T; nn = no[a]+no[b]; nn /= np.linalg.norm(nn, axis=1, keepdims=True)+1e-9
        co, uv, no = np.vstack([co, (co[a]+co[b])/2]), np.vstack([uv, (uv[a]+uv[b])/2]), np.vstack([no, nn]); mat, tint, hid = np.r_[mat, mat[a]], np.r_[tint, tint[a]], np.r_[hid, np.full(len(u), -1, 'i1')]; m = M.reshape(3, -1).T; c = (m >= 0).sum(1); N = [T[c == 0]]
        for r in range(3):                                                                              # one, two or three sides are cut
            t, x = T[:, [r, (r+1) % 3, (r+2) % 3]], m[:, [r, (r+1) % 3, (r+2) % 3]]; z = (c == 1) & (x[:, 0] >= 0); N += [np.c_[t[z, 0], x[z, 0], t[z, 2]], np.c_[x[z, 0], t[z, 1], t[z, 2]]]
            z = (c == 2) & (x[:, 2] < 0); N += [np.c_[x[z, 0], t[z, 1], x[z, 1]], np.c_[t[z, 0], x[z, 0], x[z, 1]], np.c_[t[z, 0], x[z, 1], t[z, 2]]]
        z = c == 3; N += [np.c_[T[z, 0], m[z, 0], m[z, 2]], np.c_[m[z, 0], T[z, 1], m[z, 1]], np.c_[m[z, 2], m[z, 1], T[z, 2]], np.c_[m[z, 0], m[z, 1], m[z, 2]]]; T = np.vstack(N)
    g.update(V_co=co.astype('f4'), V_no=no.astype('f4'), V_uv=uv.astype('f4'), V_mat=mat, V_tint=tint, V_idx=T.ravel().astype('i4')); say('hidden ends:', n0, '->', len(T), 'triangles'); c0 = np.bincount(mat[T[:, 0]].astype(int)); print({i: int(c0[i]) for i in np.argsort(-c0)[:12]})
def geo():
    B = mod.build(); out = dict(bulbs=np.array(B, 'f4'), mats=np.array([[*m['a'], m['kind'], *m['b'], m['gloss'], m['sheen'], m['emit'], 0, 0] for m in MATS], 'f4'))
    d, info = collect('V'); i, inv = weld((d['co'], 2e3), (d['no'], 60), (d['uv'], 500), (d['mat'], 1), (d['tint'], 100)); say('V', len(inv)//3, 'triangles', len(i), 'vertices')
    out.update({f'V_{k}': d[k][i] for k in ('co', 'no', 'uv', 'mat', 'tint')}, V_idx=whole(inv).astype('i4'))
    d, info = collect('S'); n = len(d['co']); ob = d['obj']; vi, vid = weld((ob, 1), (d['co'], 1e4)); lm = np.zeros((n, 2)); names = np.array([x[1] for x in info])[ob]; wt = np.array([x[0] for x in info])[ob]
    for nm, (a, b) in ISL.items(): m = names == nm; lm[m] = d['co'][m][:, [a, b]]
    free = names == ''; f3 = free.reshape(-1, 3)[:, 0]; me = bpy.data.meshes.new('u'); me.from_pydata(d['co'][vi].tolist(), [], vid.reshape(-1, 3)[f3].tolist()); me.update(); me.uv_layers.new(name='lm'); o = bpy.data.objects.new('u', me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=.3, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    q = np.empty(len(me.loops)*2, 'f4'); me.uv_layers['lm'].data.foreach_get('uv', q); assert len(q)//2 == free.sum(); lm[free] = q.reshape(-1, 2)
    isl = np.zeros(n//3, int); isl[f3] = islands(lm[free], vid[free])+100
    for k, nm in enumerate(ISL): isl[(names == nm).reshape(-1, 3)[:, 0]] = k
    isl = np.unique(isl, return_inverse=True)[1].ravel(); N = isl.max()+1; p = d['co'].reshape(-1, 3, 3); a3 = np.linalg.norm(np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0]), axis=1); u = lm.reshape(-1, 3, 2); e1, e2 = u[:, 1]-u[:, 0], u[:, 2]-u[:, 0]; a2 = np.abs(e1[:, 0]*e2[:, 1]-e1[:, 1]*e2[:, 0])
    flat = np.bincount(isl, (names != '').reshape(-1, 3)[:, 0].astype(float), N) > 0; k = np.sqrt(np.bincount(isl, a3, N)/np.maximum(np.bincount(isl, a2, N), 1e-12)); k[flat] = 1; w_ = np.zeros(N); w_[isl] = wt[::3]; lm *= np.repeat((k*w_)[isl], 3)[:, None]
    ic = np.repeat(isl, 3); lo = np.full((N, 2), 1e9); hi = -lo; np.minimum.at(lo, ic, lm); np.maximum.at(hi, ic, lm); size = hi-lo; pad = 4; s, pl = pack(size[:, 0], size[:, 1], RES, pad); say(N, 'islands', round(s), 'texels per metre')
    q = (lm-lo[ic])*s; r = pl[ic, 2] == 1; q[r] = q[r][:, ::-1]; lm = (q+pl[ic, :2]+pad/2)/RES
    i, inv = weld((d['co'], 2e3), (d['no'], 60), (d['uv'], 500), (d['mat'], 1), (d['tint'], 100), (lm, RES*8)); say('S', n//3, 'triangles', len(i), 'vertices'); out.update({f'S_{k}': d[k][i] for k in ('co', 'no', 'uv', 'mat', 'tint')}, S_idx=whole(inv).astype('i4'), S_lm=lm[i].astype('f4'))
    if sys.argv[2] != 'room': finer(out)
    if hasattr(mod, 'extra'): out['extra'] = np.array(json.dumps(mod.extra()))
    if hasattr(mod, 'relief'): mod.relief(f'{W}/relief.npy')
    np.savez(f'{W}/geo.npz', **out)

def denoise(img):
    lib = glob.glob(sys.prefix+'/lib/python*/site-packages/bpy/lib/libOpenImageDenoise.so*')[0]; L = ctypes.CDLL(lib); P = ctypes.c_void_p; S = ctypes.c_size_t
    L.oidnNewDevice.restype = P; L.oidnNewDevice.argtypes = [ctypes.c_int]; L.oidnCommitDevice.argtypes = [P]; L.oidnNewFilter.restype = P; L.oidnNewFilter.argtypes = [P, ctypes.c_char_p]
    L.oidnSetSharedFilterImage.argtypes = [P, ctypes.c_char_p, P, ctypes.c_int, S, S, S, S, S]; L.oidnCommitFilter.argtypes = [P]; L.oidnExecuteFilter.argtypes = [P]; L.oidnSetFilterBool.argtypes = [P, ctypes.c_char_p, ctypes.c_bool]; L.oidnGetDeviceError.argtypes = [P, ctypes.POINTER(ctypes.c_char_p)]; L.oidnGetDeviceError.restype = ctypes.c_int
    dev = L.oidnNewDevice(1); L.oidnCommitDevice(dev); img = np.ascontiguousarray(img, 'f4'); h, w = img.shape[:2]
    for kind in (b'RTLightmap', b'RT'):
        out = np.zeros_like(img); f = L.oidnNewFilter(dev, kind); L.oidnSetSharedFilterImage(f, b'color', img.ctypes.data, 3, w, h, 0, 0, 0); L.oidnSetSharedFilterImage(f, b'output', out.ctypes.data, 3, w, h, 0, 0, 0)
        if kind == b'RT': L.oidnSetFilterBool(f, b'hdr', True)
        L.oidnCommitFilter(f); L.oidnExecuteFilter(f); e = ctypes.c_char_p(); c = L.oidnGetDeviceError(dev, ctypes.byref(e))
        if c == 0 and out.max() > 0: say('denoised with', kind); return out
        say('denoiser', kind, c, e.value)
    return img
def dilate(img, ok, n):
    img = img.copy(); ok = ok.copy()
    for _ in range(n):
        s = np.zeros_like(img); c = np.zeros(ok.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): k = np.roll(ok, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1))*k[..., None]; c += k
        new = (~ok) & (c > 0); img[new] = s[new]/c[new][:, None]; ok |= new
    return img

def light(which, spp, threads):
    mod.build(); g = np.load(f'{W}/geo.npz')
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH' or o.get('grp') != 'N': bpy.data.objects.remove(o)
        elif which != 'bulb': o.hide_render = True
    keep = {m.name for o in bpy.context.scene.objects for m in o.data.materials} if which == 'bulb' else set()
    A = make('S', *[g[f'S_{k}'] for k in ('co', 'no', 'uv', 'mat', 'idx')], g['S_lm'][g['S_idx']]); B = make('V', *[g[f'V_{k}'] for k in ('co', 'no', 'uv', 'mat', 'idx')]); im = bpy.data.images.new('b', RES, RES, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
        if which != 'town' and m.name not in keep: nt.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        if m.name in keep: nt.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
    if hasattr(mod, 'snow_relief'): mod.snow_relief([m for m in bpy.data.materials if 'i' in m and MATS[m['i']]['scale'] == .36][0], f'{W}/relief.npy')
    dirs = np.array([(1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (0, -1, 0), (0, 1, 0)], 'f4')                          # the page's +x -x +y -y +z -z
    white = M('#ffffff', '#ffffff', 'clay'); t = white.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; white.node_tree.nodes.active = t; probes = []
    for x, y, z, _, _, h in getattr(mod, 'SPOTS', {}).values(): o = ball(.1, white, (x, y, z+h), n=24); o.hide_render = True; probes.append(o)
    G_ = getattr(mod, 'GRID', dict(x=0, y=0, d=1, nx=1, ny=1, z=(0, 1))); gz = getattr(mod, 'gz', lambda x, y: 0); cells = [(G_['x']+i*G_['d'], G_['y']+j*G_['d'], z+gz(G_['x']+i*G_['d'], G_['y']+j*G_['d'])) for z in G_['z'] for j in range(G_['ny']) for i in range(G_['nx'])]; o = ball(.05, white, n=16 if len(cells) < 300 else 10); u0 = np.array([v.co for v in o.data.vertices]); f0 = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('grid'); me.from_pydata(np.vstack([u0+c for c in cells]).tolist(), [], [tuple(v+k*len(u0) for v in p) for k in range(len(cells)) for p in f0]); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.materials.append(white); me.update(); air = bpy.data.objects.new('grid', me); bpy.context.scene.collection.objects.link(air); air.hide_render = True
    for a in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'): setattr(air, a, False)
    mod.light(which); cycles(spp, threads); sc = bpy.context.scene; b = sc.render.bake; b.margin = 0; b.use_clear = False; sc.cycles.bake_type = 'DIFFUSE'
    def run(o, flt):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        if o is A:
            im.pixels.foreach_set(np.zeros(RES*RES*4, 'f4')); o.data.uv_layers.active = o.data.uv_layers['lm']; bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, target='IMAGE_TEXTURES', margin=0, use_clear=False, uv_layer='lm'); px = np.empty(RES*RES*4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(RES, RES, 4); ok = px[..., 3] > .5; say(which, flt, 'covered', round(ok.mean(), 3)); c = dilate(px[..., :3], ok, 5); c = denoise(c); return c.astype('f2'), ok
        a = o.data.color_attributes.new(name='c', type='FLOAT_COLOR', domain='POINT'); o.data.color_attributes.active_color = a; bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, target='VERTEX_COLORS'); q = np.empty(len(o.data.vertices)*4, 'f4'); a.data.foreach_get('color', q); o.data.color_attributes.remove(a); len(q) > 9999 and say(which, flt, 'vertices'); return q.reshape(-1, 4)[:, :3]
    out = {}
    for name, flt in ((('key', {'DIRECT'}), ('keyi', {'INDIRECT'})) if which == 'key' else ((which, {'DIRECT', 'INDIRECT'}),)):
        out[f'S_{name}'], out['ok'] = run(A, flt); cycles(spp*3, threads); out[f'V_{name}'] = run(B, flt); cycles(256, threads); pr = []
        for o in probes:
            o.hide_render = False; q = run(o, flt); o.hide_render = True; n = np.array([v.co for v in o.data.vertices]); n /= np.linalg.norm(n, axis=1, keepdims=True); wt = np.maximum(n@dirs.T-.75, 0); pr.append((wt.T@q)/wt.sum(0)[:, None] if name != 'key' else np.repeat(q.max(0)[None], 6, 0))
        out[f'P_{name}'] = np.array(pr); cycles(128 if len(cells) < 300 else 40, threads); air.hide_render = False; q = run(air, flt).reshape(len(cells), len(u0), 3); air.hide_render = True; n = u0/np.linalg.norm(u0, axis=1, keepdims=True); wt = np.maximum(n@dirs.T-.75, 0)
        out[f'G_{name}'] = np.einsum('vd,cvk->cdk', wt/wt.sum(0), q) if name != 'key' else np.repeat(q.max(1)[:, None], 6, 1); cycles(spp, threads)
    np.savez(f'{W}/L_{which}.npz', **out); say('saved', which)

if __name__ == '__main__': geo() if sys.argv[1] == 'geo' else trim() if sys.argv[1] == 'trim' else light(sys.argv[4], int(sys.argv[5]) if len(sys.argv) > 5 else 16, int(sys.argv[6]) if len(sys.argv) > 6 else 1)
