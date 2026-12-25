"""Everything the page needs -> small files.  python pack.py <work> <cat.npz> <textures> <out>
Numbers become whole numbers, neighbours are subtracted, bytes are split into planes, then deflate."""
import sys, os, json, zlib, numpy as np
from PIL import Image
work, catf, tex, out = sys.argv[1:5]; g = np.load(f'{work}/geo.npz'); L = {k: np.load(f'{work}/L_{k}.npz') for k in ('sky', 'moon', 'lamp', 'town', 'fill', 'key', 'fire', 'bulb') if os.path.exists(f'{work}/L_{k}.npz')}
MIX = dict(sky=(.24, .33, .53), moon=5.2, lamp=3.1, town=1.35, fill=0, key=.18, keyi=.14, fire=4.7, bulb=2.7)      # how much of each light: the whole mood of the evening is set here
OUT = dict(sky=.6, moon=.6, town=1.3)                                                 # the same for everything outside the house
if 'OUT' in os.environ: OUT.update(json.loads(os.environ['OUT']))
if 'MIX' in os.environ: MIX.update(json.loads(os.environ['MIX']))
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
def tri_order(idx, key): t = idx.reshape(-1, 3); return t[np.argsort(key[t[:, 0]], kind='stable')].ravel()
lum = lambda c: c.astype('f4')@np.array([.3, .55, .15], 'f4')
code = lambda x, s: np.clip(np.sqrt(np.maximum(x, 0)/s)*255+.5, 0, 255).astype('u1')
c_ = g['V_co']; away = ((np.abs(c_[:, 0]) > 4.6) | (c_[:, 1] > 3.35) | (c_[:, 1] < -2.95) | (c_[:, 2] < -.12) | (c_[:, 2] > 3.72)).astype('f4')[:, None]      # points outside the house
def part(n, what):
    w = np.array(MIX[n], 'f4')*(.35 if what == 'G' and n == 'moon' else 1); return w*(1-away)+np.array(OUT[n], 'f4')*away if what == 'V' and n in OUT else w
def calm(k, what):                                                                                     # everything that never changes, in one map
    return sum(part(n, what)*L[n][f'{what}_{n}'].astype('f4') for n in ('sky', 'moon', 'lamp', 'town', 'fill') if n in L and np.any(MIX[n]))+MIX['keyi']*L['key'][f'{what}_keyi'].astype('f4')
class One(dict):
    def __init__(s, k): s.k = k
    def __getitem__(s, n): return L[s.k][n].astype('f4')*MIX[s.k]
D = {k: One(k) for k in ('key', 'fire', 'bulb')}; rest, vrest = calm(0, 'S'), calm(0, 'V'); prest, grest = calm(0, 'P'), calm(0, 'G'); pc = lambda *a: float(np.round(max(np.percentile(x, 99.8) for x in a)*1.1, 3))
import ast, re
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'room.py')).read(); room = eval(re.search(r'^SPOTS = (dict\(.*\))$', src, re.M).group(1)); k_ = ast.literal_eval(re.search(r'^KEY, KEYAT = (\(.*?\)),', src, re.M).group(1)); KEY = [k_[0], k_[2], -k_[1]]
S_ = dict(rest=min(1.8, pc(rest, vrest)), key=pc(lum(D['key']['S_key']), lum(D['key']['V_key'])), **{k: min(m, pc(lum(D[k][f'S_{k}']), lum(D[k][f'V_{k}']))) for k, m in (('fire', 6), ('bulb', 2.4))}); print('brightest value of each map', S_)
P = Pack(); meta = {}
def net():                                                                                                   # light over the floor for the walking cat, the rows run from back to front
    q = eval(re.search(r'^GRID = (dict\(.*?\)\))', src, re.M).group(1)); nz, ny, nx = len(q['z']), q['ny'], q['nx']; o = np.arange(nz*ny*nx).reshape(nz, ny, nx)[:, ::-1].ravel(); r = grest[o]; f = lum(D['fire']['G_fire'][o]); b = lum(D['bulb']['G_bulb'][o]); k = D['key']['G_key'][o].reshape(len(o), -1).max(1); all_ = r.mean((1, 2)); ok = (all_ > .22*np.median(all_)).astype(int); print('light net', len(o), 'points,', int((1-ok).sum()), 'inside furniture'); n = lambda a: np.round(a, 3).ravel().tolist()
    return dict(n=[nx, ny, nz], o=[q['x'], q['z'][0], -(q['y']+(ny-1)*q['d'])], d=q['d'], h=q['z'][1]-q['z'][0], rest=n(r), fire=n(f), bulb=n(b), key=n(k), ok=ok.tolist())
def geometry(name, pre, sel):
    idx = g[f'{pre}_idx']; co = g[f'{pre}_co']; t = idx.reshape(-1, 3); idx = t[sel(co[t[:, 0]])].ravel(); o, idx = first_use(idx); v = yup(co[o]); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/(hi-lo)*65535)
    P.add(name+'I', idx, 'u32'); P.add(name+'P', q, 'u16'); P.add(name+'N', np.round(yup(g[f'{pre}_no'][o])*127), 'i8'); uv = g[f'{pre}_uv'][o]; uv = uv-np.round(uv.mean(0)); P.add(name+'U', np.clip(np.round(uv*512), -32768, 32767), 'i16')
    P.add(name+'M', np.stack([g[f'{pre}_mat'][o], np.round(np.clip(g[f'{pre}_tint'][o], 0, 1.27)*200)], 1), 'u8'); meta[name] = dict(lo=lo.tolist(), sz=(hi-lo).tolist(), n=len(o), t=len(idx)//3)
    if pre == 'S': P.add(name+'L', np.round(np.clip(g['S_lm'][o], 0, 1)*65535), 'u16')
    else:
        P.add(name+'L', np.hstack([code(vrest[o], S_['rest']), code(lum(D['key']['V_key'][o]), S_['key'])[:, None]]), 'u8'); P.add(name+'F', np.stack([code(lum(D[k][f'V_{k}'][o]), S_[k]) for k in ('fire', 'bulb')], 1), 'u8')
    print(name, len(o), 'vertices', len(idx)//3, 'triangles')
far = lambda c: c[:, 1] > 45
geometry('s', 'S', lambda c: ~far(c)); geometry('v', 'V', lambda c: ~far(c)); geometry('f', 'V', far)
b = g['bulbs']; P.save(f'{out}/room.bin', geo=meta, mats=np.round(g['mats'], 4).ravel().tolist(), bulbs=np.round(np.stack([b[:, 0], b[:, 2], -b[:, 1], b[:, 3], b[:, 4]], 1), 3).ravel().tolist(), scale=S_, spots={k: dict(p=[s[0], s[2], -s[1]], yaw=s[3], pose=s[4], rest=np.round(prest[i], 3).tolist(), fire=np.round(lum(D['fire']['P_fire'][i]), 3).tolist(), bulb=np.round(lum(D['bulb']['P_bulb'][i]), 3).tolist(), key=round(float(D['key']['P_key'][i].max()), 3)) for i, (k, s) in enumerate(room.items())}, key=KEY, grid=net())
def img(a, name, q, size=None):
    i = Image.fromarray(a); i = i.resize((size, size), Image.LANCZOS) if size and size < i.width else i; i.save(f'{out}/{name}.webp', quality=q, method=6); import os; print(name, i.size, os.path.getsize(f'{out}/{name}.webp')//1024, 'KB')
img(code(rest, S_['rest']), 'lrest', 90); [img(code(lum(D[k][f'S_{k}']), S_[k]), f'l{k}', 88, s) for k, s in (('key', None), ('fire', 1024), ('bulb', 1024))]
if not os.path.exists(f"{out}/d1.webp"):
  for n in ("d0", "d1"): img(np.ascontiguousarray(np.asarray(Image.open(f'{tex}/{n}.png'))[::-1]), n, 84)      # row 0 = v 0, as in Blender

C = np.load(catf); P = Pack(); cm = {}
for k in sorted({n.rsplit('_', 1)[0] for n in C.files}):
    o, idx = first_use(C[f'{k}_f'].ravel()); v = C[f'{k}_v'][o]; lo, hi = v.min(0), v.max(0); P.add(k+'I', idx, 'u32'); P.add(k+'P', np.round((v-lo)/(hi-lo)*65535), 'u16'); P.add(k+'N', np.round(C[f'{k}_n'][o]*127), 'i8'); c = C[f'{k}_c'][o]; ex = np.ones((len(o), 1))
    a = C[f'{k}_a'][o][:, None] if f'{k}_a' in C else ex; l = C[f'{k}_l'][o][:, None] if f'{k}_l' in C else ex; t = C[f'{k}_t'][o][:, None] if f'{k}_t' in C else ex*0
    P.add(k+'C', np.round(np.sqrt(np.hstack([c, a**2]))*255), 'u8'); P.add(k+'X', np.round(np.hstack([l, t])*255), 'u8')
    if f'{k}_uv' in C: P.add(k+'U', np.round(C[f'{k}_uv'][o]*8192), 'i16')
    if f'{k}_si' in C: P.add(k+'S', C[f'{k}_si'][o], 'u8'); w = np.floor(C[f'{k}_sw'][o]*255+.5); w[:, 0] += 255-w.sum(1); P.add(k+'W', w, 'u8')
    cm[k] = dict(lo=lo.tolist(), sz=(hi-lo).tolist())
P.save(f'{out}/cat.bin', geo=cm)
