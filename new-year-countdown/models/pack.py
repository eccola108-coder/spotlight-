"""Everything the page needs -> small files. Numbers become whole numbers, neighbours are subtracted, bytes are split into planes, then deflate.
  python pack.py scene <room|park|square|shop|house|santahouse|feast|yard|porch|globe|tower> <work> <out>      model + light -> <name>.bin and its light maps
  python pack.py tex <textures> <out>                      detail maps
  python pack.py cat|kids|toys <file.npz> <out> [name]     figures and presents (toys: name = window for the shop window, things for Santa's things; kids: name = nick for Santa)"""
import sys, os, json, zlib, re, ast, numpy as np
from PIL import Image
# how much of each light: the whole mood of the evening is set here. OUT: the same for everything outside the house
MIX = dict(room=dict(sky=(.24, .33, .53), moon=5.2, lamp=3.1, town=1.35, fill=0, key=.18, keyi=.14, fire=4.7, bulb=2.7),
           park=dict(sky=(.18, .30, .62), moon=(1.2, 1.6, 2.3), lamp=.85, town=1.05, key=.18, keyi=.10, fire=3.2, bulb=3.0),
           tower=dict(sky=(.24, .33, .53), moon=1.0, lamp=1.0, town=1.0, key=.18, keyi=.14, fire=0, bulb=2.0),
           square=dict(sky=(.18, .30, .62), moon=(1.3, 1.72, 2.45), lamp=.95, town=1.05, key=.18, keyi=.10, fire=3.2, bulb=1.75),
           house=dict(sky=(.18, .30, .62), moon=(.75, 1.0, 1.5), lamp=1.0, town=1.05, key=.15, keyi=.10, fire=0, bulb=1.5),
           santahouse=dict(sky=(.18, .30, .62), moon=(.9, 1.2, 1.8), lamp=1.3, town=1.05, fill=1.0, key=.28, keyi=.20, fire=2.3, bulb=1.5),
           feast=dict(sky=(.18, .30, .62), moon=(.9, 1.2, 1.8), lamp=1.3, town=1.05, fill=1.12, key=.28, keyi=.20, fire=2.3, bulb=1.5),
           yard=dict(sky=(.18, .30, .62), moon=(.36, .50, .80), lamp=1.0, town=1.05, fill=.75, key=.29, keyi=.17, fire=0, bulb=1.5),
           porch=dict(sky=(.18, .30, .62), moon=(.36, .50, .80), lamp=.75, town=.80, fill=.80, key=.29, keyi=.17, fire=0, bulb=.90),
           globe=dict(sky=(.24, .33, .52), moon=(.42, .50, .66), lamp=.75, town=.80, fill=.92, key=.34, keyi=.20, fire=0, bulb=.80),
           shop=dict(sky=(.18, .30, .62), moon=(1.1, 1.5, 2.2), lamp=1.0, town=1.05, fill=1.0, key=.15, keyi=.10, fire=0, bulb=1.5))
OUT = dict(room=dict(sky=.6, moon=.6, town=1.3))
CELL = dict(santahouse=(6., 6., 99.), feast=(6., 6., 99.), yard=(6., 6., 99.), porch=(6., 6., 99.), globe=(6., 6., 99.), park=(6., 6., 99.), square=(6., 6., 99.), shop=(6., 6., 99.), house=(6., 6., 99.), tower=(99., 99., 3.6))                                                # size of the pieces that are drawn or left out together
SMALL = dict(santahouse=dict(rest=1280, key=1024, fire=640, bulb=640), feast=dict(rest=1152, key=896, fire=576, bulb=576), yard=dict(rest=1024, key=720, bulb=512), porch=dict(rest=1024, key=720, bulb=448), globe=dict(rest=832, key=640, bulb=384))                 # places with smaller light maps
CAP = dict(rest=1.8, fire=6, bulb=2.4)                                              # brightest value that a map may hold
BITS = dict(u8=8, i8=8, u16=16, i16=16, u32=24)
class Pack:
    def __init__(s): s.h = {}; s.b = []; s.o = 0
    def add(s, name, a, t):
        a = np.asarray(a); a = a.reshape(len(a), -1).astype('i8'); n, k = a.shape; b = BITS[t]; m = (1 << b)-1
        d = np.diff(a, axis=0, prepend=np.zeros((1, k), 'i8')) & m; d = np.where(d > m >> 1, d-(m+1), d); z = ((d << 1) ^ (d >> 63)) & m
        by = b''.join(((z[:, c] >> (8*p)) & 255).astype('u1').tobytes() for c in range(k) for p in range(b//8)); s.h[name] = [t, n, k, s.o]; s.b.append(by); s.o += len(by)
    def save(s, path, **meta): h = json.dumps(dict(a=s.h, **meta), separators=(',', ':')).encode(); h += b' '*(-len(h) % 4); raw = len(h).to_bytes(4, 'little')+h+b''.join(s.b); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(raw)+c.flush(); open(path, 'wb').write(z); print(path.split('/')[-1], len(raw)//1024, '->', len(z)//1024, 'KB')
def yup(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)
def first_use(idx): _, i = np.unique(idx, return_index=True); order = idx[np.sort(i)]; new = np.empty(idx.max()+1, int); new[order] = np.arange(len(order)); return order, new[idx]
lum = lambda c: c.astype('f4')@np.array([.3, .55, .15], 'f4')
code = lambda x, s: np.clip(np.sqrt(np.maximum(x, 0)/s)*255+.5, 0, 255).astype('u1')
pc = lambda *a: float(np.round(max(np.percentile(x, 99.8) if len(x) else 0 for x in a)*1.1, 3))
def img(a, path, q, size=None):
    i = Image.fromarray(a); i = i.resize((size, size), Image.LANCZOS) if size and size < i.width else i; i.save(path, quality=q, method=6); print(path.split('/')[-1], i.size, os.path.getsize(path)//1024, 'KB')

def seep(g, L):
    """a point inside a wall or a post has no light at all: it takes the light of its neighbours, or the visible part would go dark towards it"""
    t = g['V_idx'].reshape(-1, 3); _, p = np.unique(np.round(g['V_co']*2e3).astype('i8'), axis=0, return_inverse=True); p = p.ravel(); total = sum(L[k][f'V_{k}'].astype('f4').sum(1) for k in L); names = [(k, f'V_{n}') for k in L for n in ((k, 'keyi') if k == 'key' else (k,))]; L.update({k: dict(L[k]) for k in L})
    V = {n: L[k][n].astype('f4').copy() for k, n in names}; dark = total < 2e-3; e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); print('points without light', int(dark.sum()), end=' ')
    for _ in range(12):
        q = e[dark[e[:, 0]] & ~dark[e[:, 1]]]
        if not len(q): break
        c = np.bincount(q[:, 0], minlength=len(dark)); new = c > 0
        for n in V: V[n][new] = np.stack([np.bincount(q[:, 0], V[n][q[:, 1], i], len(dark)) for i in range(3)], 1)[new]/c[new][:, None]
        dark &= ~new
    print('left', int(dark.sum())); [L[k].__setitem__(n, V[n]) for k, n in names]
def join(g, L, box, back=.6):
    """the wide snow meets the fine snow of the middle without a line: the same height at the edge, and its light runs softly into the light of the middle"""
    x0, x1, y0, y1 = box; c = g['V_co']; m = np.where((g['V_mat'] == g['S_mat'][np.argmin(abs(g['S_co'][:, :2]-[x0, y0]).sum(1))]) | (g['V_mat'] == 1))[0]; q = np.stack([np.clip(c[m, 0], x0, x1), np.clip(c[m, 1], y0, y1)], 1); d = np.linalg.norm(c[m, :2]-q, axis=1); ok = (d < 5) & (c[m, 1] < y1+(5 if y1 > 0 else back)); m, q, d = m[ok], q[ok], d[ok]
    e = np.where((g['S_co'][:, 0] < x0+.01) | (g['S_co'][:, 0] > x1-.01) | (g['S_co'][:, 1] < y0+.01) | (g['S_co'][:, 1] > y1-.01))[0]; near = np.array([e[np.argmin(((g['S_co'][e, :2]-a)**2).sum(1))] for a in q]); w = np.exp(-(d/1.6)**2)[:, None]; c[m[d < .01], 2] += .019
    for k in L:
        for n in ((k, 'keyi') if k == 'key' else (k,)):
            M = L[k][f'S_{n}']; h = M.shape[0]; f = np.array([np.median(M[max(0, int(v)-2):int(v)+3, max(0, int(u)-2):int(u)+3].reshape(-1, 3).astype('f4'), 0) for u, v in g['S_lm'][near]*h]); L[k][f'V_{n}'][m] = L[k][f'V_{n}'][m]*(1-w)+f*w
    print('edge of the snow:', int((d < .01).sum()), 'points')
def scene(name, work, out):
    g = np.load(f'{work}/geo.npz', allow_pickle=False); L = {k: np.load(f'{work}/L_{k}.npz') for k in ('sky', 'moon', 'lamp', 'town', 'fill', 'key', 'fire', 'bulb') if os.path.exists(f'{work}/L_{k}.npz')}
    if name != 'room': seep(g, L)
    if name in ('park', 'square', 'shop', 'house', 'santahouse', 'feast', 'yard', 'porch', 'globe'): g = {k: g[k] for k in g.files}; join(g, L, dict(park=(-12.0, 15.0, -6.4, 9.6), square=(-4.6, 8.6, -4.6, 5.0), shop=(-5.0, 5.0, -3.0, -.02), house=(-5.0, 5.0, -5.0, -.02), santahouse=(-5.6, 5.6, -6.8, -3.46), feast=(-5.6, 5.6, -6.8, -3.46), yard=(-4.8, 4.8, -3.4, 2.05), porch=(-4.8, 4.8, -3.6, 1.30), globe=(-6.4, 6.4, -4.8, 2.4))[name], 5 if name == 'house' else .6)                    # IN in park.py, square.py, shop.py, house.py, santahouse.py, feast.py, yard.py, porch.py and globe.py
    mix = dict(MIX[name]); outs = dict(OUT.get(name, {})); mix.update(json.loads(os.environ.get('MIX', '{}'))); outs.update(json.loads(os.environ.get('OUT', '{}'))); lm = 'S_co' in g
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name+'.py')).read(); const = lambda k, d=None: (lambda m: eval(m.group(1)) if m else d)(re.search(rf'^{k} = (.*)$', src, re.M)); spots = const('SPOTS', {}); grid = const('GRID'); key = eval(re.search(r'^KEY, KEYAT = (\(.*?\)),', src, re.M).group(1))
    c_ = g['V_co']; away = ((np.abs(c_[:, 0]) > 4.6) | (c_[:, 1] > 3.35) | (c_[:, 1] < -2.95) | (c_[:, 2] < -.12) | (c_[:, 2] > 3.72)).astype('f4')[:, None] if outs else 0      # points outside the house
    zero = np.zeros(1, 'f4')
    def part(n, what):
        w = np.array(mix[n], 'f4')*(.35 if name == 'room' and what == 'G' and n == 'moon' else 1); return w*(1-away)+np.array(outs[n], 'f4')*away if what == 'V' and n in outs else w
    def calm(what):                                                                                     # everything that never changes, in one map
        return sum(part(n, what)*L[n][f'{what}_{n}'].astype('f4') for n in ('sky', 'moon', 'lamp', 'town', 'fill') if n in L and np.any(mix.get(n, 0)))+(mix['keyi']*L['key'][f'{what}_keyi'].astype('f4') if 'key' in L else 0)
    def lit(k, what, sub=None): x = L[k][f'{what}_{k}'].astype('f4') if k in L else None; return None if x is None else lum(x if sub is None else x[sub])*mix[k]
    vrest = calm('V'); rest = calm('S') if lm else vrest; S_ = {k: min(CAP.get(k, 99), max(.05, pc(*(lit(k, w).ravel() for w in ('S', 'V') if (lm or w == 'V') and k in L)))) if k in L else .05 for k in ('key', 'fire', 'bulb')}; S_ = dict(rest=min(CAP['rest'], pc(rest.ravel(), vrest.ravel())), **S_); print('brightest value of each map', S_)
    P = Pack(); meta = {}; W_ = g['V_mat']
    def geometry(nm, pre, sel):
        idx = g[f'{pre}_idx']; co = g[f'{pre}_co']; t = idx.reshape(-1, 3); keep = sel(co[t[:, 0]], g[f'{pre}_mat'][t[:, 0]]); cells = None
        if pre == 'V' and nm == 'v' and os.path.exists(f'{work}/drop.npy'): keep &= ~np.load(f'{work}/drop.npy')
        if name == 'tower' and pre == 'S':                                                                   # the narrow sides of the boards round the clock: seen edge-on they draw thin lines across the dial
            q = co[t]; n = np.cross(q[:, 1]-q[:, 0], q[:, 2]-q[:, 0]); n = abs(n[:, 0])/(np.linalg.norm(n, axis=1)+1e-12); keep &= ~((n > .9) & (q[:, :, 1].min(1) > -1.34) & (q[:, :, 1].max(1) < -1.18) & (q[:, :, 2].max(1) > 7))
        t = t[keep]
        if nm == 'v' and name != 'room' and len(t):                                                          # neighbours stand together, so that the page can leave out what is behind the camera
            m = co[t].mean(1); c = np.floor(m/np.array(CELL[name])+.5).astype(int); _, c = np.unique(c, axis=0, return_inverse=True); c = c.ravel(); o = np.argsort(c, kind='stable'); t, c = t[o], c[o]; cells = []
            for k in range(c.max()+1): i = np.where(c == k)[0]; p = yup(co[t[i]].reshape(-1, 3)); q = (p.min(0)+p.max(0))/2; cells.append([int(i[0])*3, len(i)*3, *np.round(q, 2).tolist(), round(float(np.linalg.norm(p-q, axis=1).max())+.05, 2)])
        idx = t.ravel()
        if not len(idx): return
        o, idx = first_use(idx); v = yup(co[o]); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-6)*65535)
        P.add(nm+'I', idx, 'u32'); P.add(nm+'P', q, 'u16'); P.add(nm+'N', np.round(yup(g[f'{pre}_no'][o])*127), 'i8'); uv = g[f'{pre}_uv'][o]; uv = uv-np.round(uv.mean(0)); P.add(nm+'U', np.clip(np.round(uv*512), -32768, 32767), 'i16')
        P.add(nm+'M', np.stack([g[f'{pre}_mat'][o], np.round(np.clip(g[f'{pre}_tint'][o], 0, 1.27)*200)], 1), 'u8'); meta[nm] = dict(lo=lo.tolist(), sz=(hi-lo).tolist(), n=len(o), t=len(idx)//3, **(dict(cells=cells) if cells else {}))
        if pre == 'S': P.add(nm+'L', np.round(np.clip(g['S_lm'][o], 0, 1)*65535), 'u16')
        else: z = np.zeros((len(o), 1), 'u1'); w = lambda k: code(lit(k, 'V', o), S_[k])[:, None] if k in L else z; P.add(nm+'L', np.hstack([code(vrest[o], S_['rest']), w('key')]), 'u8'); P.add(nm+'F', np.hstack([w('fire'), w('bulb')]), 'u8')
        print(nm, len(o), 'vertices', len(idx)//3, 'triangles')
    far = lambda c, m: c[:, 1] > 45; old = np.array([False]*len(g['mats']))
    if name == 'room':                                                                                  # the clock tower has a model of its own now, the old one stays out
        snow2 = int(np.bincount(W_[(c_[:, 1] > 8) & (c_[:, 1] < 24) & (np.abs(c_[:, 0]) > 15)].astype(int)).argmax()); tower = lambda c, m: (np.abs(c[:, 0]+2.3) < 2.3) & (np.abs(c[:, 1]-17.5) < 2.3) & (m != snow2)
    else: tower = lambda c, m: np.zeros(len(c), bool)
    ice = lambda c, m: g['mats'][m, 7] > .999                                                              # the rink has a shader of its own
    if lm: geometry('s', 'S', lambda c, m: ~far(c, m) & ~ice(c, m)); geometry('i', 'S', ice)
    geometry('v', 'V', lambda c, m: ~far(c, m) & ~tower(c, m)); geometry('f', 'V', far)
    b = g['bulbs']; b = b[(b[:, 3] != 6) | (np.abs(b[:, 1]-16) > .1)] if name == 'room' else b; more = {}
    if name == 'square': b = b.copy(); b[(np.hypot(np.abs(b[:, 0]-2)-2.62, b[:, 1]-1.55) < .75) & (b[:, 2] < 2.2) & (b[:, 3] < 8), 4] *= .62             # the two small trees carry many lights close together
    if spots: pr = calm('P'); more['spots'] = {k: dict(p=[s[0], s[2], -s[1]], yaw=s[3], pose=s[4], rest=np.round(pr[i], 3).tolist(), fire=np.round(lit('fire', 'P')[i], 3).tolist(), bulb=np.round(lit('bulb', 'P')[i], 3).tolist(), key=round(float(L['key']['P_key'][i].max()*mix['key']), 3)) for i, (k, s) in enumerate(spots.items())}
    if grid:                                                                                             # light over the ground for everyone who walks, the rows run from back to front
        q = grid; nz, ny, nx = len(q['z']), q['ny'], q['nx']; o = np.arange(nz*ny*nx).reshape(nz, ny, nx)[:, ::-1].ravel(); r = calm('G')[o]; f, bu = [x if x is not None else r*0 for x in (lit('fire', 'G', o), lit('bulb', 'G', o))]; k = (L['key']['G_key'][o]*mix['key']).reshape(len(o), -1).max(1); all_ = r.mean((1, 2)); ok = (all_ > .22*np.median(all_)).astype(int); print('light net', len(o), 'points,', int((1-ok).sum()), 'inside furniture'); n = lambda a: np.round(a, 3).ravel().tolist()
        more['grid'] = dict(n=[nx, ny, nz], o=[q['x'], q['z'][0], -(q['y']+(ny-1)*q['d'])], d=q['d'], h=q['z'][1]-q['z'][0], rest=n(r), fire=n(f), bulb=n(bu), key=n(k), ok=ok.tolist())
    if 'extra' in g: more.update(json.loads(str(g['extra'])))
    P.save(f'{out}/{name}.bin', geo=meta, mats=np.round(g['mats'], 4).ravel().tolist(), bulbs=np.round(np.stack([b[:, 0], b[:, 2], -b[:, 1], b[:, 3], b[:, 4]], 1), 3).ravel().tolist() if len(b) else [], scale=S_, key=[key[0], key[2], -key[1]], **more)
    sm = SMALL.get(name, {})
    if lm: img(code(rest, S_['rest']), f'{out}/{name}-rest.webp', 90, sm.get('rest')); [img(code(lit(k, 'S'), S_[k]) if k in L else np.zeros((8, 8), 'u1'), f'{out}/{name}-{k}.webp', 88, sm.get(k, s)) for k, s in (('key', None), ('fire', 1024), ('bulb', 1024))]

def toys(npz, out, name='toys'):
    """presents and the things in them (toys.py), toys of the shop window (window_toys.py, name = window): colour, soft shade, no baked light"""
    C = np.load(npz); P = Pack(); cm = {}
    for k in sorted({n[:-3] for n in C.files if n.endswith('_co')}):
        o, idx = first_use(C[f'{k}_f'].ravel()); v = yup(C[f'{k}_co'][o]); lo, hi = v.min(0), v.max(0); P.add(k+'I', idx, 'u32'); P.add(k+'P', np.round((v-lo)/np.maximum(hi-lo, 1e-6)*65535), 'u16'); P.add(k+'N', np.round(yup(C[f'{k}_no'][o])*127), 'i8'); uv = C[f'{k}_uv'][o]; uv = uv-np.round(uv.mean(0)); P.add(k+'U', np.clip(np.round(uv*512), -32768, 32767), 'i16')
        P.add(k+'M', np.stack([C[f'{k}_mat'][o], np.round(np.clip(C[f'{k}_tint'][o], 0, 1.27)*200), np.round(np.sqrt(np.clip(C[f'{k}_ao'][o], 0, 1))*255)], 1), 'u8'); cm[k] = dict(lo=lo.tolist(), sz=(hi-lo).tolist(), n=len(o), t=len(idx)//3)
    more = {} if 'box' not in C.files else dict(box=np.round(C['box'], 3).tolist(), lamps=np.round(np.stack([C['lamps'][:, 0], C['lamps'][:, 2], -C['lamps'][:, 1], C['lamps'][:, 3], C['lamps'][:, 4]], 1), 4).tolist()); P.save(f'{out}/{name}.bin', geo=cm, mats=np.round(C['mats'], 4).ravel().tolist(), **more)

def tex(src, out):
    for n in ('d0', 'd1'): img(np.ascontiguousarray(np.asarray(Image.open(f'{src}/{n}.png'))[::-1]), f'{out}/{n}.webp', 84)      # row 0 = v 0, as in Blender

def figure(C, k, P, cm):
    o, idx = first_use(C[f'{k}_f'].ravel()); v = C[f'{k}_v'][o]; lo, hi = v.min(0), v.max(0); P.add(k+'I', idx, 'u32'); P.add(k+'P', np.round((v-lo)/(hi-lo)*65535), 'u16'); P.add(k+'N', np.round(C[f'{k}_n'][o]*127), 'i8'); cm[k] = dict(lo=lo.tolist(), sz=(hi-lo).tolist())
    if f'{k}_uv' in C: P.add(k+'U', np.clip(np.round(C[f'{k}_uv'][o]*8192), -32768, 32767), 'i16')
    if f'{k}_si' in C: P.add(k+'S', C[f'{k}_si'][o], 'u8'); w = np.floor(C[f'{k}_sw'][o]*255+.5); w[:, 0] += 255-w.sum(1); P.add(k+'W', w, 'u8')
    return o
def cat(npz, out):
    C = np.load(npz); P = Pack(); cm = {}
    for k in sorted({n.rsplit('_', 1)[0] for n in C.files}):
        o = figure(C, k, P, cm); c = C[f'{k}_c'][o]; ex = np.ones((len(o), 1)); a = C[f'{k}_a'][o][:, None] if f'{k}_a' in C else ex; l = C[f'{k}_l'][o][:, None] if f'{k}_l' in C else ex; t = C[f'{k}_t'][o][:, None] if f'{k}_t' in C else ex*0
        P.add(k+'C', np.round(np.sqrt(np.hstack([c, a**2]))*255), 'u8'); P.add(k+'X', np.round(np.hstack([l, t])*255), 'u8')
    P.save(f'{out}/cat.bin', geo=cm)
def kids(npz, out, name='kids'):
    C = np.load(npz); P = Pack(); cm = {}; q = lambda a: np.clip(np.round(a*255), 0, 255)
    for k in ('girl', 'girlF', 'boy', 'boyF', 'santa', 'santaF', 'face', 'skis', 'skates', 'book', 'man', 'ball', 'gift', 'bear', 'bob', 'tim', 'hair', 'choco', 'pack', 'bubble', 'fir', 'tbaubles', 'tlights', 'tstars', 'ttop', 'table', 'cake', 'salad', 'tv', 'toybox', 'bowl', 'plates', 'dadface', 'funny', 'funnycat', 'bun'):
        if f'{k}_f' not in C: continue
        o = figure(C, k, P, cm); c = lambda n: C[f'{k}_{n}'][o]
        if k == 'face': P.add('faceK', q(c('mark')), 'u8'); continue
        P.add(k+'C', np.stack([c('slot'), q(c('shade')/1.25), q(c('mix')), q(c('a'))], 1), 'u8'); P.add(k+'X', np.stack([q(c('ln')*.5+.5), c('kind')], 1), 'u8')
    P.save(f'{out}/{name}.bin', geo=cm)

if __name__ == '__main__': dict(scene=scene, tex=tex, cat=cat, kids=kids, toys=toys)[sys.argv[1]](*sys.argv[2:])
