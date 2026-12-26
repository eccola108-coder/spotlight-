"""Models one room of a card, bakes its light and packs everything for the page.
  python bake.py <room> <out folder> [samples] [threads]      (TEX = folder of textures.py)
Out: <room>.bin (points, triangles, materials, pieces) and up to three light maps: rest (soft light, colour), key (the big lamp, casts shadows), lamp (a lamp of the room that can be switched off)."""
import sys, os, time, json, zlib, ctypes, glob; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, rooms
from PIL import Image
NAME, OUT = sys.argv[1], sys.argv[2]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48; TH = int(sys.argv[4]) if len(sys.argv) > 4 else 1; RES = int(os.environ.get('LM', 1280)); T0 = time.time(); say = lambda *a: print(f'[{NAME} {time.time()-T0:.0f}s]', *a, flush=True)

def weld(*cols): a = np.concatenate([np.round(c.reshape(len(c), -1)*q).astype('i8') for c, q in cols], 1); _, i, inv = np.unique(a, axis=0, return_index=True, return_inverse=True); return i, inv.ravel()
def islands(uv, vid):
    """faces that share a corner (same point, same uv) belong together"""
    _, key = weld((vid.astype('f8'), 1), (uv.astype('f8'), 1e5)); p = np.arange(key.max()+1); f = key.reshape(-1, 3)
    while True:
        m = p[f].min(1); q = p.copy(); np.minimum.at(q, f.ravel(), np.repeat(m, 3)); q = q[q]
        if (q == p).all(): break
        p = q
    return np.unique(p[f[:, 0]], return_inverse=True)[1].ravel()
def pack(w, h, size, pad):
    """skyline packing: the largest scale that fits, and places"""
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
    lo, hi = 20, 700; res = None
    for _ in range(10):
        m = (lo+hi)/2; r = go(m)
        if r is None: hi = m
        else: lo, res = m, (m, r)
    return res
def make(name, co, no, uv, mat, idx, lm=None):
    me = bpy.data.meshes.new(name); nt = len(idx)//3; me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel()); me.loops.add(len(idx)); me.loops.foreach_set('vertex_index', idx)
    me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(nt)*3); used = np.unique(mat[idx]); slot = np.zeros(used.max()+1, int); slot[used] = np.arange(len(used))
    byi = {m['i']: m for m in bpy.data.materials if 'i' in m}; [me.materials.append(byi[int(u)]) for u in used]; me.polygons.foreach_set('material_index', slot[mat[idx[::3]]]); me.polygons.foreach_set('use_smooth', np.ones(nt, bool))
    l = me.uv_layers.new(name='d'); l.data.foreach_set('uv', uv[idx].ravel())
    if lm is not None: l = me.uv_layers.new(name='lm'); l.data.foreach_set('uv', lm[idx].ravel())
    me.update(); me.normals_split_custom_set(no[idx].tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
whole = lambda idx: (lambda t: t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])].ravel())(idx.reshape(-1, 3))
def denoise(img):
    lib = glob.glob(sys.prefix+'/lib/python*/site-packages/bpy/lib/libOpenImageDenoise.so*')[0]; L = ctypes.CDLL(lib); P = ctypes.c_void_p; S = ctypes.c_size_t
    L.oidnNewDevice.restype = P; L.oidnNewDevice.argtypes = [ctypes.c_int]; L.oidnCommitDevice.argtypes = [P]; L.oidnNewFilter.restype = P; L.oidnNewFilter.argtypes = [P, ctypes.c_char_p]
    L.oidnSetSharedFilterImage.argtypes = [P, ctypes.c_char_p, P, ctypes.c_int, S, S, S, S, S]; L.oidnCommitFilter.argtypes = [P]; L.oidnExecuteFilter.argtypes = [P]; L.oidnSetFilterBool.argtypes = [P, ctypes.c_char_p, ctypes.c_bool]
    dev = L.oidnNewDevice(1); L.oidnCommitDevice(dev); img = np.ascontiguousarray(img, 'f4'); h, w = img.shape[:2]
    for kind in (b'RTLightmap', b'RT'):
        out = np.zeros_like(img); f = L.oidnNewFilter(dev, kind); L.oidnSetSharedFilterImage(f, b'color', img.ctypes.data, 3, w, h, 0, 0, 0); L.oidnSetSharedFilterImage(f, b'output', out.ctypes.data, 3, w, h, 0, 0, 0)
        if kind == b'RT': L.oidnSetFilterBool(f, b'hdr', True)
        L.oidnCommitFilter(f); L.oidnExecuteFilter(f)
        if out.max() > 0: return out
    say('no denoiser'); return img
def dilate(img, ok, n):
    img = img.copy(); ok = ok.copy()
    for _ in range(n):
        s = np.zeros_like(img); c = np.zeros(ok.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): k = np.roll(ok, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1))*k[..., None]; c += k
        new = (~ok) & (c > 0); img[new] = s[new]/c[new][:, None]; ok |= new
    return img

# ---------- model -> arrays ----------
reset(); spec = rooms.ROOMS[NAME]() or {}; dS, iS = collect('S'); dP, iP = collect('P', len(iS)); dV, iV = collect('V')
d = {k: np.concatenate([dS[k], dP[k]]) if dP else dS[k] for k in dS}; info = iS+iP; mv = np.concatenate([np.zeros(len(dS['co']), bool), np.ones(len(dP['co']) if dP else 0, bool)]); n = len(d['co']); ob = d['obj']; wt = np.array([x[0] for x in info])[ob]; pt = np.array([x[2] for x in info])[ob]
vi, vid = weld((ob, 1), (d['co'], 1e4)); me = bpy.data.meshes.new('u'); me.from_pydata(d['co'][vi].tolist(), [], vid.reshape(-1, 3).tolist()); me.update(); me.uv_layers.new(name='lm'); o = bpy.data.objects.new('u', me); bpy.context.scene.collection.objects.link(o)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=.3, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
q = np.empty(len(me.loops)*2, 'f4'); me.uv_layers['lm'].data.foreach_get('uv', q); lm = q.reshape(-1, 2).astype('f8'); assert len(lm) == n; bpy.data.objects.remove(o)
isl = islands(lm, vid); N = isl.max()+1; p = d['co'].reshape(-1, 3, 3); a3 = np.linalg.norm(np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0]), axis=1); u = lm.reshape(-1, 3, 2); e1, e2 = u[:, 1]-u[:, 0], u[:, 2]-u[:, 0]; a2 = np.abs(e1[:, 0]*e2[:, 1]-e1[:, 1]*e2[:, 0]); k = np.sqrt(np.bincount(isl, a3, N)/np.maximum(np.bincount(isl, a2, N), 1e-12)); w_ = np.zeros(N); w_[isl] = wt[::3]; lm *= np.repeat((k*w_)[isl], 3)[:, None]
ic = np.repeat(isl, 3); lo = np.full((N, 2), 1e9); hi = -lo; np.minimum.at(lo, ic, lm); np.maximum.at(hi, ic, lm); size = hi-lo; pad = 3; s, pl = pack(size[:, 0], size[:, 1], RES, pad); q = (lm-lo[ic])*s; r = pl[ic, 2] == 1; q[r] = q[r][:, ::-1]; lm = (q+pl[ic, :2]+pad/2)/RES
i, inv = weld((d['co'], 4e3), (d['no'], 60), (d['uv'], 500), (d['mat'], 1), (d['tint'], 100), (lm, RES*8), (pt, 1), (mv, 1)); S = {k: d[k][i] for k in ('co', 'no', 'uv', 'mat', 'tint')}; S['lm'] = lm[i].astype('f4'); S['pt'] = pt[i]; t = inv.reshape(-1, 3); m3 = mv.reshape(-1, 3)[:, 0]; idS, idP = whole(t[~m3].ravel()).astype('i4'), whole(t[m3].ravel()).astype('i4')
V = None
if dV: i, inv = weld((dV['co'], 2e3), (dV['no'], 60), (dV['uv'], 500), (dV['mat'], 1), (dV['tint'], 100)); V = {k: dV[k][i] for k in ('co', 'no', 'uv', 'mat', 'tint')}; V['pt'] = np.array([x[2] for x in iV])[dV['obj'][i]]; idV = whole(inv).astype('i4')
say(N, 'islands', round(s), 'texels/m,', len(idS)//3, '+', len(idP)//3, '+', len(idV)//3 if V else 0, 'triangles,', len(S['co']), '+', len(V['co']) if V else 0, 'points')

# ---------- light ----------
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH' and o.get('grp') != 'N': bpy.data.objects.remove(o)
A = make('S', *[S[k] for k in ('co', 'no', 'uv', 'mat')], idS, S['lm']); B = make('P', *[S[k] for k in ('co', 'no', 'uv', 'mat')], idP, S['lm']) if len(idP) else None; C = make('V', *[V[k] for k in ('co', 'no', 'uv', 'mat')], idV) if V else None
if B:                                                                     # what moves throws no baked shadow: the page draws its shadow live
    for a in ('visible_diffuse', 'visible_glossy', 'visible_shadow'): setattr(B, a, False)
im = bpy.data.images.new('b', RES, RES, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
for m in bpy.data.materials:
    if m.node_tree: nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; nt.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
own = [o for o in bpy.context.scene.objects if o.type == 'LIGHT']; KEY = sun(rooms.SUN, rooms.KEY_K, rooms.KEY_C, 9); fill = rooms.fill(); bg = bpy.context.scene.world.node_tree.nodes['Background']; amb = (*lin(rooms.AMB_C), 1)
def on(what):
    KEY.hide_render = what != 'key'
    for o in own: o.hide_render = what != 'lamp'
    for o in fill: o.hide_render = what != 'rest'
    bg.inputs[0].default_value = amb; bg.inputs[1].default_value = rooms.AMB_K*spec.get('amb', 1) if what == 'rest' else 0
def bake(flt, spp):
    cycles(spp, TH); bpy.context.scene.render.bake.margin = 0; out = {}; im.pixels.foreach_set(np.zeros(RES*RES*4, 'f4'))
    for o in (A, B):
        if o: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; o.data.uv_layers.active = o.data.uv_layers['lm']; bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, target='IMAGE_TEXTURES', margin=0, use_clear=False, uv_layer='lm')
    px = np.empty(RES*RES*4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(RES, RES, 4); ok = px[..., 3] > .5; out['S'] = denoise(dilate(px[..., :3], ok, 6)); out['ok'] = ok
    if C:
        cycles(spp*3, TH); a = C.data.color_attributes.new(name='c', type='FLOAT_COLOR', domain='POINT'); C.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); C.select_set(True); bpy.context.view_layer.objects.active = C; bpy.ops.object.bake(type='DIFFUSE', pass_filter=flt, target='VERTEX_COLORS'); q = np.empty(len(C.data.vertices)*4, 'f4'); a.data.foreach_get('color', q); C.data.color_attributes.remove(a); out['V'] = q.reshape(-1, 4)[:, :3]
    return out
L = {}; on('rest'); L['rest'] = bake({'DIRECT', 'INDIRECT'}, SPP); on('key'); L['key'] = bake({'DIRECT'}, max(16, SPP//2)); q = bake({'INDIRECT'}, SPP); say('light')
for k in ('S', 'V'):
    if k in q: L['rest'][k] = L['rest'][k]+q[k]
if own: on('lamp'); L['lamp'] = bake({'DIRECT', 'INDIRECT'}, SPP); say('lamp')

# ---------- small files ----------
BITS = dict(u8=8, i8=8, u16=16, i16=16, u32=24)
class Pack:
    def __init__(s): s.h = {}; s.b = []; s.o = 0
    def add(s, name, a, t):
        a = np.asarray(a); a = a.reshape(len(a), -1).astype('i8'); n, k = a.shape; b = BITS[t]; m = (1 << b)-1
        d = np.diff(a, axis=0, prepend=np.zeros((1, k), 'i8')) & m; d = np.where(d > m >> 1, d-(m+1), d); z = ((d << 1) ^ (d >> 63)) & m
        by = b''.join(((z[:, c] >> (8*p)) & 255).astype('u1').tobytes() for c in range(k) for p in range(b//8)); s.h[name] = [t, n, k, s.o]; s.b.append(by); s.o += len(by)
    def save(s, path, **meta): h = json.dumps(dict(a=s.h, **meta), separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); raw = len(h).to_bytes(4, 'little')+h+b''.join(s.b); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw)+c.flush(); open(path, 'wb').write(z); say(os.path.basename(path), len(raw)//1024, '->', len(z)//1024, 'KB')
yup = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
def first_use(idx): _, i = np.unique(idx, return_index=True); order = idx[np.sort(i)]; new = np.empty(idx.max()+1, int); new[order] = np.arange(len(order)); return order, new[idx]
lum = lambda c: c.astype('f4')@np.array([.3, .55, .15], 'f4')
code = lambda x, s: np.clip(np.sqrt(np.maximum(x, 0)/s)*255+.5, 0, 255).astype('u1')
os.makedirs(OUT, exist_ok=True); scale = {k: float(np.round(max(np.percentile(L[k]['S'][L[k]['ok']], 99.8), .05)*1.08, 3)) for k in L}; pk = Pack(); geo = {}
for k in L:
    a = code(L[k]['S'][::-1] if k == 'rest' else np.repeat(lum(L[k]['S'][::-1])[..., None], 3, 2), scale[k]); f = f'{OUT}/{NAME}-{k}.webp'; Image.fromarray(a).save(f, quality=86 if k == 'rest' else 80, method=6); say(os.path.basename(f), os.path.getsize(f)//1024, 'KB')
def put(key, g, idx, light):
    order, idx = first_use(idx); co = yup(g['co'][order]); lo, sz = co.min(0), np.maximum(co.max(0)-co.min(0), 1e-4); geo[key] = dict(lo=np.round(lo, 5).tolist(), sz=np.round(sz, 5).tolist()); pk.add(key+'I', idx, 'u32'); pk.add(key+'P', np.round((co-lo)/sz*65535), 'u16'); pk.add(key+'N', np.round(yup(g['no'][order])*127), 'i8')
    uv = g['uv'][order]; uv = uv-np.floor(uv.min(0)); pk.add(key+'U', np.round(uv*512).astype('i8') % 32768, 'u16'); pk.add(key+'M', np.stack([g['mat'][order], np.clip(g['tint'][order]*200, 0, 255), g['pt'][order]], 1), 'u8')
    if light: pk.add(key+'L', np.concatenate([code(L['rest']['V'][order], scale['rest']), code(lum(L['key']['V'][order]), scale['key'])[:, None], code(lum(L['lamp']['V'][order]), scale['lamp'])[:, None] if 'lamp' in L else np.zeros((len(order), 1), 'u1')], 1), 'u8')
    else: l = g['lm'][order]; pk.add(key+'L', np.round(np.stack([l[:, 0], 1-l[:, 1]], 1)*65535), 'u16')
put('s', S, idS, False)
if len(idP): put('p', S, idP, False)
if V: put('v', V, idV, True)
pk.save(f'{OUT}/{NAME}.bin', geo=geo, scale=scale, parts=PARTS, mats=[float(np.round(x, 4)) for m in MATS for x in (*m['a'], m['kind'], *m['b'], m['gloss'], m['sheen'], m['emit'], 0, 0)], bulbs=[round(float(x), 4) for b in spec.get('bulbs', []) for x in (b[0], b[2], -b[1], b[3], b[4])], at=spec.get('at', {}))
