"""Small things of the snow globe (task 10, "My New Year"). python mine.py <out.npz> [bulbs.json]. Axes as in kids.py; every part has only bone 0.
fir, tbaubles, tlights, tstars, ttop    the tree and what hangs on it, all in the same coordinates (0 on the ground, 2 m high)
table, cake, salad, tv, toybox, bowl, plates    0 at the middle of the bottom
dadface, funny, bun    in the coordinates of the standing child, bone 0 = its head (14); funnycat: in the coordinates of the cat's head"""
import sys, os, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
SRC = open(f'{HERE}/kids.py').read(); exec(compile(SRC.split('# ---------- the boy ----------')[0], 'kids.py', 'exec'))                     # only its tools
_s = SRC.index('def rbox('); exec(compile(SRC[_s:SRC.index('air = lambda', _s)], 'kids.py', 'exec'))                                       # box with round edges
from scipy.spatial import cKDTree
WOOD = HAIR; air = lambda p: 9*np.ones(p.shape[:-1]); b0 = on(0); rs = np.random.RandomState(5); TAU = 2*np.pi; pol = lambda a, r, y: V(r*np.sin(a), y, r*np.cos(a))

# ---------- tools ----------
def samples(v, f, n=9000):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; k = np.cross(b-a, c-a); A = np.linalg.norm(k, axis=1)/2; r = np.random.RandomState(1); i = r.choice(len(f), n, p=A/A.sum()); u, w = r.rand(2, n); m = u+w > 1; u[m] = 1-u[m]; w[m] = 1-w[m]
    return a[i]+(b-a)[i]*u[:, None]+(c-a)[i]*w[:, None], k[i]/(2*A[i][:, None]), A.sum()/n
def shadow(v, n, occ, R, k=1.0):
    """how much of the sky a point sees: small discs all over the surfaces"""
    P, N, A = occ; t = cKDTree(P); out = np.ones(len(v))
    for i, near in enumerate(t.query_ball_point(v+n*.002, R)):
        if not near: continue
        d = P[near]-v[i]-n[i]*.002; r2 = (d*d).sum(1)+1e-9; r = np.sqrt(r2); d = d/r[:, None]; out[i] -= k*(A*np.maximum(0, d@n[i])*np.maximum(0, -(d*N[near]).sum(1))/(np.pi*r2+A)*(1-r/R)).sum()
    return np.clip(out, .22, 1)
class T(Kid):
    def __init__(s, R=.2, occ=None, k=1.0): super().__init__(air); s.R, s.occ, s.k = R, occ, k
    def put(s, v, n, f, slot, kind, uv=None, **e): s.add(np.asarray(v, 'f8'), np.asarray(n, 'f8'), f, slot, kind, b0(v), uv, **{'a': np.ones(len(v)), **e})
    def sheet(s, P, slot, kind, wrap=True, out=None, uv=None, **e):
        """rows of points -> surface; the normals come from the finished shape. out: -1 turns it inside out, else away from its middle; +1 / 0 = as the rows run"""
        P = np.asarray(P, 'f8'); r, c = P.shape[:2]; v = P.reshape(-1, 3); i, j = np.meshgrid(np.arange(r-1), np.arange(c if wrap else c-1), indexing='ij'); i, j = i.ravel(), j.ravel(); j2 = (j+1) % c; a, b, d, g = i*c+j, i*c+j2, (i+1)*c+j2, (i+1)*c+j; f = np.vstack([np.stack([a, b, d], 1), np.stack([a, d, g], 1)])
        _, w = np.unique(np.round(v*1e6).astype('i8'), axis=0, return_inverse=True); w = w.ravel(); same = np.zeros(len(v), int)
        for q in (0, r-1):                                                                                     # a row that is one point
            if np.ptp(v[q*c:q*c+c], 0).max() < 1e-7: same[q*c:q*c+c] = 1
        ids = np.arange(len(v)); 
        for q in (0, r-1):
            if same[q*c]: ids[q*c:q*c+c] = q*c
        f = ids[f]; k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); ok = np.linalg.norm(k, axis=1) > 1e-10; f, k = f[ok], k[ok]
        if out is None or out == -1:
            m = v[f].mean(1); q = (k*(m-v.mean(0))).sum() > 0
            if q != (out is None): f = f[:, ::-1]; k = -k
        elif out == 0: f = f[:, ::-1]; k = -k
        n = np.zeros_like(v); [np.add.at(n, f[:, q], k) for q in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True)+1e-12; s.put(v, n, f, slot, kind, uv, **e); return P
    def lathe(s, prof, n, slot, kind, c=(0, 0, 0), relief=None, xf=None, out=1, **e):
        """profile (radius, height) from the bottom up on the outside; relief(a, r, y) -> r, y"""
        a = np.linspace(0, TAU, n, endpoint=False); P = []
        for r, y in prof: R, Y = relief(a, r, y) if relief and r > 1e-6 else (r, y); P.append(np.stack(np.broadcast_arrays(R*np.sin(a), Y, R*np.cos(a)), -1))
        P = np.array(P, 'f8'); P = xf(P) if xf else P; return s.sheet(P+V(*c), slot, kind, out=out, **{k: (v(P.reshape(-1, 3)) if callable(v) else v) for k, v in e.items()})
    def blob(s, c, r, slot, kind, n=10, m=6, xf=None, **e): r = V(*r) if np.ndim(r) else V(r, r, r); return s.lathe([(np.sin(t), -np.cos(t)) if 0 < i < m else (0, -np.cos(t)) for i, t in enumerate(np.linspace(0, np.pi, m+1))], n, slot, kind, c, xf=lambda P: xf(P*r) if xf else P*r, **e)
    def box(s, c, h, r, slot, kind, k=1, turn=None, **e): v, n, f = boxm(c, h, r, turn, k); s.put(v, n, f, slot, kind, **e)
    def chunk(s, c, h, r, slot, kind, turn=None, **e):
        """a box with cut edges, 44 triangles; the soft edge comes from the normals"""
        h = V(*h); co = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], 'f8'); v = []; n = []
        for q in co:
            for ax in range(3): o = q*(h-r); o[ax] = q[ax]*h[ax]; v.append(o); m = np.zeros(3); m[ax] = q[ax]; n.append(m)
        v = np.array(v); n = np.array(n); I = lambda q, ax: int((q[0] > 0)*4+(q[1] > 0)*2+(q[2] > 0))*3+ax; f = []; quad = lambda a, b, c, d: f.extend([(a, b, c), (a, c, d)])
        for ax in range(3):
            u, w = (ax+1) % 3, (ax+2) % 3
            def C(sa, su1, sw1): q = [0, 0, 0]; q[ax], q[u], q[w] = sa, su1, sw1; return q
            for sa in (-1, 1): quad(*[I(C(sa, a, b), ax) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for su1 in (-1, 1):
                for sw1 in (-1, 1): quad(I(C(-1, su1, sw1), u), I(C(1, su1, sw1), u), I(C(1, su1, sw1), w), I(C(-1, su1, sw1), w))
        for k in range(8): f.append((k*3, k*3+1, k*3+2))
        f = np.array(f); k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*v[f].mean(1)).sum(1) < 0; f[fl] = f[fl][:, ::-1]; v = v+V(*c)
        if turn: w = np.array([turn(q) for q in v]); n = np.array([turn(q+d*.01) for q, d in zip(v, n)])-w; n /= np.linalg.norm(n, axis=1, keepdims=True); v = w
        s.put(v, n, f, slot, kind, **e)
    def pipe(s, P, r, slot, kind, m=6, **k): e = {q: k.pop(q) for q in ('shade', 'mix') if q in k}; M = Mesh(); d = np.ptp(np.array(P, 'f8'), 0); k = k if k or d[1] < 3*max(d[0], d[2]) else dict(up=V(0, 0, 1)); M.tube(P, r, (1, 1, 1), m, **k); v, n, f, _, uv = M.all(); s.put(v, n, f, slot, kind, uv, **e)
    def clay(s, fn, lo, hi, h, slot, kind, inside=None, **e):
        v, n, f = grid(fn, lo, hi, h)
        if inside: f = f[~(inside(v) < -.006)[f].all(1)]; u, i = np.unique(f, return_inverse=True); v, n, f = v[u], n[u], i.reshape(-1, 3)
        s.put(v, n, f, slot, kind, **e)
    def done(s, name, floor=0):
        o = 0; F = []
        for p in s.P: F.append(p['f']+o); o += len(p['v'])
        v = np.vstack([p['v'] for p in s.P]).astype('f8'); n = np.vstack([p['n'] for p in s.P]).astype('f8'); occ = samples(v, np.vstack(F))
        a = shadow(v, n, occ, s.R, s.k); a = np.minimum(a, shadow(v, n, s.occ, .16, .8)) if s.occ else a; o = 0
        if floor: a = a*(1-floor*np.clip(-n[:, 1]*.6+.4, 0, 1)*np.exp(-np.maximum(v[:, 1], 0)/.05))
        for p in s.P: p['a'] = (p['a']*a[o:o+len(p['v'])]).astype('f4'); o += len(p['v'])
        Kid.done(s, name); return occ
def frame(o, d, up=(0, 1, 0)):
    """local z -> direction d, y about up; places points at o"""
    z = V(*d)/np.linalg.norm(d); x = np.cross(V(*up), z); x /= np.linalg.norm(x); y = np.cross(z, x); B = np.stack([x, y, z]); return lambda P: np.asarray(P)@B+V(*o)
def star(K, r, th, slot, kind, xf, m=10, back=True, **e):
    """puffy star in the plane x, y, looks to +z"""
    a = np.arange(m)/m*TAU; k = np.abs(((a/TAU*5+.5) % 1)-.5)*2; R = r*(1-.50*ss(-.10, 1.02, k)); ring_ = lambda q, z, o=0: np.stack([(R*q+o)*np.sin(a), (R*q+o)*np.cos(a), np.full(m, z)], -1)
    rows = [ring_(0, th), ring_(.55, th*.80), ring_(.97, th*.22)]+([ring_(.97, -th*.22), ring_(0, -th*.8)] if back else [ring_(.93, -th*.3)]); K.sheet(xf(np.array(rows)), slot, kind, out=None if back else 1, **e)

# ---------- the tree ----------
EDGE = (.37, .585, .80, 1.01, 1.205, 1.385, 1.55, 1.70); ROUT = (.672, .60, .525, .45, .375, .300, .225, .150); LOBES = (15, 14, 12, 11, 9, 8, 7, 5); TOP = [EDGE[i+1]+.17 for i in range(7)]+[1.995]; RIN = [.10, .09, .08, .07, .06, .05, .04, .010]; PH = [.21*i*3 for i in range(8)]
JIT = [rs.uniform(-.06, .05, n) for n in LOBES]; DRP = [rs.uniform(-.018, .018, n) for n in LOBES]
def bough(i, a, t):
    """a point of layer i: angle a, t from the trunk (0) to the tip (1)"""
    n = LOBES[i]; a = np.asarray(a, 'f8'); t = np.asarray(t, 'f8'); u = (a-PH[i])/TAU*n; k = np.round(u).astype(int) % n; c = np.abs(np.cos(np.pi*(u-np.round(u)))); w = np.abs(c)**.75
    R = ROUT[i]*(.74+.26*w)*(1+np.array(JIT[i])[k]*w*t); r = RIN[i]+(R-RIN[i])*t; y = TOP[i]+(EDGE[i]-TOP[i])*t**.72+(.052*(c-.62)*ss(.0, .75, t)+.020*t**5-.030*(1-w)*t+np.array(DRP[i])[k]*w*t)*min(1, ROUT[i]/.35+.25)
    return np.stack([r*np.sin(a), y, r*np.cos(a)], -1)
def bnorm(i, a, t, e=.01): g = np.cross(bough(i, a+e, t)-bough(i, a-e, t), bough(i, a, t+e)-bough(i, a, t-e)); g = g/np.linalg.norm(g, axis=-1, keepdims=True); return g*np.sign(g[..., 1:2])
def pine(K):
    for i, n in enumerate(LOBES):
        a = PH[i]+np.arange(n*4)/(n*4)*TAU; rows = [bough(i, a, np.full(len(a), t)) for t in ((.04, .45, .80, 1.0) if i < 7 else (.0, .25, .65, 1.0))]; e = rows[-1]; q = e*V(.93, 1, .93)-V(0, .030, 0)*min(1, ROUT[i]/.3); rows += [q, e*V(.45, 1, .45)+V(0, .035, 0)][:2 if i < 6 else 1]
        sh = np.repeat([.74, .90, 1.06, 1.20, .80, .5][:len(rows)], len(a))*(1+.07*np.sin(np.arange(len(rows)*len(a))*2.1)); K.sheet(rows, 'coat', WOOD, out=0, shade=sh)
        for k in range(n):                                                                                     # snow lies on the boughs
            z = rs.rand(); m = 7
            if z < .12: continue
            b = (np.arange(m)+.5)/m*TAU; big = z > .45; wa, wt, t0 = TAU/n*(rs.uniform(.40, .47) if big else rs.uniform(.22, .32)), rs.uniform(.27, .34) if big else rs.uniform(.15, .20), rs.uniform(.60, .66) if big else rs.uniform(.74, .82); a0 = PH[i]+k/n*TAU+rs.uniform(-.05, .05)*TAU/n; rows = []; sz = min(1, ROUT[i]/.32); wob = 1+rs.uniform(-.14, .14, m)+.0*b; wid = .72+.28*np.cos(b)
            for q, h in ((1, -.007), (.80, .016*sz), (0, .030*sz)): A = a0+wa*q*wob*wid*np.sin(b); t = np.clip(t0+wt*q*wob*np.cos(b), .1, 1.0); rows.append(bough(i, A, t)+bnorm(i, A, np.minimum(t, .97))*h)
            K.sheet(rows, 'white', SNOW, out=None)
K = T(.22, k=1.15); pine(K); K.lathe([(.055, .16), (.045, .42)], 6, 'legs', WOOD)
ri = lambda a, r, y: (r*(1-.022*np.abs(np.cos(a*5))**2), y)
K.lathe([(0, .004), (.128, .004), (.140, .016), (.172, .204), (.181, .216), (.180, .238), (.158, .238), (.150, .205)], 20, 'boots', WOOD, relief=ri, shade=lambda P: .95+.10*np.sin(np.floor((np.arctan2(P[:, 0], P[:, 2])/TAU*14+.5) % 14)*2.4))
for r, y in ((.1475, .055), (.1665, .160)): K.lathe([(r-.006, y-.016), (r+.007, y-.010), (r+.009, y+.010), (r-.004, y+.018)], 16, 'gold', LEATHER)
K.lathe([(.156, .208), (.10, .236), (0, .248)], 10, 'white', SNOW, relief=lambda a, r, y: (r, y+.008*np.sin(3*a+r*30)))
FIR = K.done('fir', .3); fv = parts['fir']['v']
used = set()
def tips(n, start, rows, step=2.39996):
    """n places at the tips of the boughs, evenly round the tree and up it, each only once"""
    out = []; W = np.array([ROUT[i]*LOBES[i]**.5 for i in rows]); cum = np.cumsum(W)/W.sum()
    for j in range(n):
        i = rows[int(np.searchsorted(cum, (j+.5)/n))]; a = start+j*step; k = min((abs(((PH[i]+q/LOBES[i]*TAU-a+np.pi) % TAU)-np.pi), q) for q in range(LOBES[i]) if (i, q) not in used)[1]; used.add((i, k)); out.append((i, PH[i]+k/LOBES[i]*TAU))
    return out
K = T(.06, FIR); COL = (('scarf', 0), ('mitt', 0), ('trim', 0), ('scarf', 1), ('mitt', 0), ('scarf', 0), ('trim', 1), ('mitt', 1))
for j, (i, a) in enumerate(tips(22, .15, range(7))):
    sl, pt = COL[j % 8]; r = (.064, .058, .068, .055)[j % 4]*(1 if i < 5 else .82); p = bough(i, a, .97)+pol(a, .022, -.030-r*.86); band = (lambda P, r=r: np.clip(1.05-np.abs(P[:, 1]/r-.02)*1.9, 0, 1)) if pt and sl != 'trim' else 0
    K.blob(p, (r, r*.96, r), sl, LEATHER, 10, 6, mix=band); K.lathe([(r*.32, r*.86), (r*.27, r*1.14), (0, r*1.34)], 6, 'gold', LEATHER, p)
    if pt and sl == 'trim': [K.blob(p+pol(a+b, r*.93*np.cos(e), r*.93*np.sin(e)), r*.19, 'scarf', LEATHER, 5, 2) for b, e in ((-.62, .12), (0, -.12), (.62, .12), (0, .55), (0, -.75))]
K.done('tbaubles')
def hull(a, y, da=.20, dy=.055): w = (fv[:, 1] > y-dy) & (fv[:, 1] < y+dy); q = fv[w]; d = np.abs(((np.arctan2(q[:, 0], q[:, 2])-a+np.pi) % TAU)-np.pi) < da; r = np.hypot(q[:, 0], q[:, 2]); return r[d].max() if d.any() else .05
def spiral(y0, y1, turns, n, a0, smooth, lift, sag=0):
    from scipy.ndimage import gaussian_filter1d as gf; t = np.linspace(0, 1, n); s = 1-(1-t*.93)**1.55; s = s/s[-1]; a = a0+turns*TAU*s**.9; a = a0+turns*TAU*t; y = y0+(y1-y0)*t; r = np.array([hull(b, h) for b, h in zip(a, y)]); r = np.maximum(gf(r, smooth, mode='nearest'), r-.02)+lift; return a, np.stack([r*np.sin(a), y+sag*np.sin(a*9), r*np.cos(a)], -1)
K = T(.05, FIR); a, P = spiral(.40, 1.80, 4.35, 96, -.9, 1.5, .012, .010); K.pipe(P, .0066, 'legs', LEATHER, 3); L = np.append(0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))); BUL = []
for j, s in enumerate((np.arange(28)+.5)/28*L[-1]):
    p = np.array([np.interp(s, L, P[:, i]) for i in range(3)]); o = V(p[0], 0, p[2])/np.hypot(p[0], p[2]); d = o*.8+V(0, -.6 if j % 2 else .55, 0); d /= np.linalg.norm(d); X = frame(p, d); sl = ('extra', 'mitt', 'extra', 'scarf')[j % 4]; g = lambda Q, X=X: X(Q[..., [0, 2, 1]])
    K.lathe([(.0125, 0), (.0145, .024)], 5, 'legs', LEATHER, xf=g, out=None); K.lathe([(.012, .022), (.0245, .044), (.019, .068), (0, .088)], 8, sl, LEATHER, xf=g, out=None); BUL.append([*np.round(p+d*.052, 3).tolist(), ('extra', 'mitt', 'scarf').index(sl)])
K.done('tlights')
if len(sys.argv) > 2: json.dump(BUL, open(sys.argv[2], 'w'), separators=(',', ':'))
K = T(.05, FIR); used = {u for u in used}
for j, (i, a) in enumerate(tips(18, 1.3, range(7))):
    r = (.088, .074, .082)[j % 3]*(1 if i < 5 else .80); p = bough(i, a, .97)+pol(a, .030, -.012); star(K, r, r*.40, ('gold', 'trim')[j % 2], LEATHER if j % 2 == 0 else FELT, frame(p, pol(a, 1, .20), (np.cos(a)*.18*(-1)**j, 1, -np.sin(a)*.18*(-1)**j)))
K.done('tstars')
K = T(.08, FIR); star(K, .150, .052, 'gold', LEATHER, frame((0, 2.055, 0), (0, 0, 1)), 20); K.lathe([(.030, 1.915), (.026, 1.985)], 8, 'gold', LEATHER)
def ribbon(P, w, out, slot='scarf', pts=(-1, -.96, 0, .96, 1), **e):
    """a band along P, w = half width along the slope of the tree, its edges bend inwards and are light"""
    P = np.asarray(P); O = np.asarray(out); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); U = np.cross(O, D); U /= np.linalg.norm(U, axis=1, keepdims=True); O = np.cross(D, U); u = np.array(pts); w = np.broadcast_to(w, (len(P),)); dep = np.where(np.abs(u) == 1, -.014, np.where(np.abs(u) > .9, -.003, .004))
    Q = P[:, None]+U[:, None]*(u[None]*w[:, None])[..., None]+O[:, None]*dep[None, :, None]; K.sheet(Q, slot, FELT, wrap=False, out=e.get('out', 0), mix=np.tile(np.where(np.abs(u) > .9, .76, -.35), len(P))); K.sheet(Q[:, [0, -1]], slot, FELT, wrap=False, out=1-e.get('out', 0), shade=.75)
A0 = -.12-3.25*TAU; a, P = spiral(.47, 1.77, 3.25, 84, A0+.12, 2.5, .016); O = np.stack([np.sin(a), np.full(len(a), .38), np.cos(a)], -1); ribbon(P, np.interp(np.linspace(0, 1, len(P)), [0, .6, 1], [.050, .046, .030]), O)
BP = P[np.argmin(np.abs(P[:, 1]-1.02)+np.abs(a-TAU*np.round(a/TAU))*.6)]; ba = np.arctan2(BP[0], BP[2]); X = frame(BP+pol(ba, .034, .012), pol(ba, 1, .22))                                                      # the bow sits in front
for s, up in ((-1, .10), (1, .16)):
    t = np.linspace(0, 1, 10); b = TAU*t; h = .5*(1-np.cos(b)); q = np.stack([s*(.004+.158*h), .062*np.sin(b)*(.35+.65*h)*0+up*.45*h, .030+.034*np.sin(b)*(.4+.6*h)], -1); w = .020+.050*ss(0, .75, h); Q = np.stack([np.stack([q[:, 0], q[:, 1]+w*u, q[:, 2]], -1) for u in (-1, 0, 1)], 1)
    Q = X(Q); K.sheet(Q, 'scarf', FELT, wrap=False, out=1, mix=np.tile([.76, -.6, .76], 10)); K.sheet(Q, 'scarf', FELT, wrap=False, out=0, shade=.80)
for s, ln in ((-1, .24), (1, .29)):
    c = curve([(s*.004, -.01, .024), (s*.050, -.07, .040), (s*.066, -ln*.6, .030), (s*.100, -ln, .044)], 6); w = np.linspace(.022, .044, len(c)); Q = np.stack([np.stack([c[:, 0]+w*u, c[:, 1]+s*w*u*.35-(.030*(1-abs(u))*0+.0)+np.where(np.arange(len(c)) == len(c)-1, .034*(1-abs(u)), 0), c[:, 2]], -1) for u in (-1, 0, 1)], 1); Q = X(Q); K.sheet(Q, 'scarf', FELT, wrap=False, out=1, mix=np.tile([.76, -.6, .76], len(c))); K.sheet(Q, 'scarf', FELT, wrap=False, out=0, shade=.8)
K.blob(X(V(0, 0, .040)), (.034, .036, .030), 'scarf', FELT, 9, 5); K.done('ttop')

# ---------- table and food ----------
K = T(.2); NA = 45; a = np.linspace(0, TAU, NA, endpoint=False); s = [0, .33, .348, .366, .400, .418, .436, .456, .474, .492, .545]; rows = []
for q in s:
    d = np.clip((q-.345)/.20, 0, 1.05); f_ = ss(0, 1, d); r = min(q, .345)+(.016*np.sin(min(1, max(0, q-.345)/.03)*np.pi/2) if q > .345 else 0)+f_*(.010*np.cos(a*10)+.006*np.cos(a*5+1)); y = .62-max(0, q-.352)*.98+f_*.005*np.cos(a*10); rows.append(np.stack(np.broadcast_arrays(r*np.sin(a), y, r*np.cos(a)), -1))
sv = np.repeat(s, NA); A = np.tile(a, len(s)); K.sheet(rows, 'hat', KNIT, out=0, uv=np.stack([sv*np.sin(A), sv*np.cos(A)], 1), mix=np.repeat([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0], NA))
e = np.array(rows[-1]); K.pipe(e, .0085, 'scarf', FELT, 3, closed=True)
K.lathe([(.075, .030), (.040, .070), (.033, .13), (.050, .20), (.034, .26), (.030, .56)], 9, 'boots', WOOD)
for b in (.5, .5+TAU/3, .5+2*TAU/3): K.pipe(curve([pol(b, .02, .085), pol(b, .11, .068), pol(b, .20, .030), pol(b, .245, .024)], 6), .025, 'boots', WOOD, 5, flat=.8)
K.done('table', .3)

K = T(.12); K.lathe([(0, .002), (.110, .002), (.118, .012), (.200, .024), (.210, .032), (.150, .024), (0, .024)], 26, 'trim', LEATHER, mix=0)
def sector(a0, a1, off, n):
    m = (a0+a1)/2; o = pol(m, off, .024); H = .128; R = .150; a = np.linspace(a0, a1, n); arc = lambda r, y: np.stack([r*np.sin(a), np.broadcast_to(y, n), r*np.cos(a)], -1)+o
    drip = .010*np.cos(a*13)+.004*np.sin(a*7); K.sheet([arc(R-.004, 0), arc(R, H-.014), arc(R-.012, H-.002), arc(0, H)], 'white', LEATHER, wrap=False, out=1)
    lo = .078+drip*1.3; K.sheet([arc(R-.001, lo-.004), arc(R+.011, lo+.010), arc(R+.009, H-.010), arc(R-.008, H+.009), arc(R*.72, H-.002)], 'scarf', LEATHER, wrap=False, out=1)          # berry glaze
    for b, sg in ((a0, 0), (a1, 1)):
        for y0, y1, sl, kd, k in ((.0, .036, 'hair', FELT, .0), (.036, .046, 'white', LEATHER, .002), (.046, .080, 'hair', FELT, 0), (.080, .090, 'scarf', LEATHER, .002), (.090, H-.008, 'hair', FELT, 0), (H-.008, H, 'white', LEATHER, .0)):
            nn = pol(b+(np.pi/2 if sg else -np.pi/2), k, 0); q = lambda r, y: pol(b, r, y)+o+nn; K.sheet([[q(0, y0), q(R-.004, y0)], [q(0, y1), q(R-.004, y1)]], sl, kd, wrap=False, out=1 if not sg else 0, shade=1.0)
    return o
CUT = .72; W2 = .38; sector(CUT+W2, CUT+TAU-W2, 0, 23); os_ = sector(CUT-W2+.02, CUT+W2-.02, .062, 6); top = .024+.128
def dollop(p, r): K.lathe([(r*1.05, -.004), (r*.92, r*.55), (r*.50, r*1.05), (0, r*1.6)], 8, 'white', FELT, p, relief=lambda a, q, y: (q*(1+.10*np.cos(a*3+y/r*2.2)), y))
def berry(p, r=.0165, sl='scarf'): K.blob(p, (r, r*.95, r), sl, LEATHER, 7, 4)
for j in range(9):
    b = CUT+j/9*TAU; o = os_-V(0, .024, 0) if j == 0 else V(0, 0, 0); dollop(o+pol(b, .108, top+.007), .021); berry(o+pol(b, .108, top+.044), .0165, 'extra' if j % 3 == 1 else 'mitt')
star(K, .042, .014, 'gold', LEATHER, frame((-.018, top+.092, -.012), (.0, 0, 1)), 20); K.pipe([(-.018, top-.004, -.012), (-.018, top+.060, -.012)], .0045, 'gold', LEATHER, 5)
for b, ln in ((.6, .055), (2.7, .055), (4.6, .055)):                                                          # leaves round the star
    X = frame((-.018, top+.004, -.012), pol(b, 1, .12)); u = np.linspace(0, 1, 5); K.sheet([[X(V(w*.020*np.sin(np.pi*t**.8), .010*np.sin(np.pi*t)-abs(w)*.007, .008+ln*t)) for w in (-1, 0, 1)] for t in u], 'coat', FELT, wrap=False, out=0)
K.done('cake')

K = T(.12); K.lathe([(0, .002), (.080, .002), (.090, .012), (.150, .050), (.196, .108), (.209, .142), (.200, .148), (.190, .126)], 23, 'boots', WOOD, shade=lambda P: .93+.10*np.sin(P[:, 1]*110))
K.lathe([(.193, .130), (.10, .150), (0, .158)], 14, 'coat', FELT, relief=lambda a, r, y: (r, y+(r < .15)*.010*np.sin(a*4)), shade=.72)
def leaf(o, d, ln, w, curl, slot='coat', sh=1.0, back=True):
    X = frame(o, d); u = np.linspace(0, 1, 4); G = lambda dy: np.array([[X(V(x*w*np.sin(np.pi*(.12+.80*t))**.7*(1+.12*np.sin(i*2.6+x*2)), curl*np.sin(np.pi*t*.8)+(abs(x)**1.5)*w*.45+.007*np.sin(i*2.4+x*5)+dy, ln*t)) for x in (-1, -.5, 0, .5, 1)] for i, t in enumerate(u)]); m = np.tile([0, .2, .62, .2, 0], 4); K.sheet(G(0), slot, FELT, wrap=False, out=0, mix=m, shade=sh); back and K.sheet(G(-.001), slot, FELT, wrap=False, out=1, shade=sh*.8)
for j in range(7): b = j/7*TAU+.2; leaf(pol(b, .095, .104), pol(b+.25, 1, .52+.25*(j % 2)), .118+.018*(j % 3), .050, .018, 'coat', (1, .86, 1.12)[j % 3])
for j in range(5): b = j/5*TAU+.5; leaf(pol(b, .010, .118), pol(b, 1, .30), .108, .044, .020, 'coat', (1.16, .95)[j % 2], False)
for b, r, y in ((.35, .105, .163), (1.75, .115, .160), (3.3, .100, .166), (4.75, .118, .160), (5.55, .036, .186)): K.blob(pol(b, r, y), (.031, .029, .031), 'scarf', LEATHER, 9, 5); K.blob(pol(b, r, y+.028), (.012, .004, .012), 'coat', FELT, 5, 2, shade=.8)
def disc(o, d, r, h, slot, inner, ri_, hi):
    X = frame(o, d); g = lambda P: X(P[..., [0, 2, 1]]); K.lathe([(r, -h), (r, h*.6), (r*.92, h)], 11, slot, LEATHER, xf=g, out=0); K.lathe([(r*.86, h*1.25), (0, h*1.3)], 11, slot, LEATHER, xf=g, out=0, mix=1.0) if inner is None else None
    if inner: K.lathe([(r*.92, h), (ri_, h*1.05)], 11, slot, LEATHER, xf=g, out=0); K.lathe([(ri_, h*.9), (ri_*.7, h+hi*.8), (0, h+hi)], 8, inner, FELT, xf=g, out=0)
for b, r, y, tl in ((1.05, .095, .170, .55), (1.32, .118, .160, .7), (2.55, .098, .170, .5), (2.85, .120, .160, .7), (4.05, .095, .170, .5), (4.3, .118, .160, .65)): disc(pol(b, r, y), pol(b, tl, 1), .034, .0045, 'hat', None, 0, 0)
for b, r, y, tl in ((.0, .055, .180, .55), (2.1, .050, .182, .35), (3.75, .040, .186, .4), (5.15, .100, .170, .6)): disc(pol(b, r, y), pol(b, tl, 1), .037, .012, 'white', 'mitt', .020, .007)
K.done('salad', .3)

# ---------- things of the room ----------
K = T(.2); TC_ = V(0, .345, 0); K.box(TC_, (.400, .225, .185), .075, 'boots', WOOD, 2); K.chunk((0, .345, .176), (.366, .194, .020), .014, 'trim', LEATHER)
SC, SH2 = V(-.082, .345, .196), V(.246, .160)                                                                # screen: middle, half size
sq = lambda q, z, k=5, m=28: (lambda a: (lambda c, s, e: np.stack([SC[0]+SH2[0]*q*c*e, SC[1]+SH2[1]*q*s*e, np.full(m, z)], -1))(np.sign(np.cos(a))*np.abs(np.cos(a))**(2/k), np.sign(np.sin(a))*np.abs(np.sin(a))**(2/k), 1))(np.arange(m)/m*TAU)
K.sheet([sq(1.12, .194), sq(1.09, .209), sq(1.02, .209), sq(.985, .197)], 'dark', LEATHER, out=1); K.sheet([sq(1.0, .1975), sq(.88, .207), sq(.5, .216), sq(0, .219)], 'extra', LEATHER, out=1)
for y, r in ((.462, .036), (.368, .036)): g = lambda P: P[..., [0, 2, 1]]*V(1, 1, 1); K.lathe([(r*1.12, 0), (r*1.10, .012), (r*.86, .014), (r*.76, .038), (0, .041)], 13, 'gold', LEATHER, (.272, y, .194), xf=g, out=0); K.chunk((.272+(.010 if y > .4 else -.012), y+.013, .2355), (.0045, .013, .003), .002, 'dark', LEATHER)
for y in (.286, .262, .238, .214): K.chunk((.272, y, .196), (.046, .0055, .004), .003, 'dark', LEATHER)
for x in (-.27, .27):
    for z in (-.10, .10): K.lathe([(0, 0), (.018, .0), (.034, .150)], 8, 'boots', LEATHER, (x*1.07, 0, z*1.15), xf=lambda P, x=x, z=z: P+np.stack([-(P[..., 1]*.18)*np.sign(x), P[..., 1]*0, -(P[..., 1]*.14)*np.sign(z)], -1), shade=.75)
K.lathe([(.062, .560), (.060, .578), (0, .598)], 12, 'dark', LEATHER, (0, 0, -.02))
for x, y in ((-.200, .725), (.165, .727)): K.pipe([(np.sign(x)*.018, .588, -.02), (x, y, -.03)], .0062, 'gold', LEATHER, 6); K.blob((x, y+.004, -.03), .020, 'scarf', LEATHER, 8, 5)
K.done('tv', .3)

K = T(.16); BX, BZ, BH = .300, .185, .29
for s_ in (-1, 1):
    for j, y in enumerate((.080, .1665, .2530)): K.chunk((0, y, s_*(BZ-.011)), (BX-.006, .0415, .011), .006, 'boots', LEATHER, shade=(.92, 1.05, .98)[(j+(s_ > 0)) % 3]); K.chunk((s_*(BX-.011), y, 0), (.011, .0415, BZ-.018), .006, 'boots', LEATHER, shade=(1.04, .93, 1.0)[(j+(s_ > 0)) % 3])
    for z in (-1, 1): K.chunk((s_*(BX-.014), .155, z*(BZ-.012)), (.022, .155, .020), .008, 'mitt', LEATHER)
star(K, .070, .014, 'gold', LEATHER, lambda P: P+V(0, .165, BZ+.002), 10, False)
for x in (-.150, .150): star(K, .038, .010, 'trim', LEATHER, lambda P, x=x: P+V(x, .165, BZ+.001), 10, False)
K.chunk((0, .205, 0), (BX-.02, .012, BZ-.02), .004, 'dark', FELT)
bm = np.array([[.78, .55, .30], [-.60, .78, .16], [-.146, -.305, .94]]); bm = np.linalg.qr(bm)[0]; bm = bm*np.sign(np.diag(bm)); K.lathe([(np.sin(t)*.108 if 0 < i < 8 else 0, -np.cos(t)*.108) for i, t in enumerate(np.linspace(0, np.pi, 9))], 18, 'scarf', LEATHER, (-.165, .325, .015), out=1, xf=lambda P: P@bm.T, mix=np.tile((np.arange(18) % 6 >= 3)*1.0, 9))
yaw = lambda c, ay, az=0: (lambda q: (lambda p: V(*c)+V(p[0]*np.cos(ay)+p[2]*np.sin(ay), p[1], -p[0]*np.sin(ay)+p[2]*np.cos(ay)))(V(q[0]*np.cos(az)-q[1]*np.sin(az), q[0]*np.sin(az)+q[1]*np.cos(az), q[2])))
CX = yaw((.055, .330, .055), .25, .20); K.chunk((0, 0, 0), (.110, .032, .052), .016, 'legs', LEATHER, CX); K.chunk((-.012, .045, 0), (.062, .030, .044), .014, 'legs', LEATHER, CX, shade=1.12); K.chunk((-.012, .046, 0), (.046, .016, .0465), .005, 'trim', LEATHER, CX); K.chunk((-.012, .046, 0), (.0645, .015, .030), .005, 'trim', LEATHER, CX)
for x in (-.062, .062):
    for z in (-1, 1): K.lathe([(.032, -.012), (.033, .008), (.024, .015)], 11, 'dark', LEATHER, out=None, xf=lambda P, x=x, z=z: np.apply_along_axis(CX, -1, np.stack([P[..., 0]+x, P[..., 2]-.026, z*(P[..., 1]+.050)], -1))); K.lathe([(.024, .014), (0, .020)], 8, 'gold', LEATHER, out=None if z > 0 else None, xf=lambda P, x=x, z=z: np.apply_along_axis(CX, -1, np.stack([P[..., 0]+x, P[..., 2]-.026, z*(P[..., 1]+.050)], -1)))
for z in (-1, 1): K.blob(CX(V(.108, .004, z*.030)), .011, 'gold', LEATHER, 7, 4)
for c, ay, az, sl in (((.215, .315, .010), .5, .15, 'coat'), ((.060, .305, -.095), -.3, .3, 'mitt'), ((.205, .405, -.010), .15, .05, 'scarf')): X = yaw(c, ay, az); K.chunk((0, 0, 0), (.045, .045, .045), .010, sl, LEATHER, X); [K.chunk(o, h, .002, 'trim', LEATHER, X) for o, h in (((0, 0, .0455), (.024, .024, .003)), ((0, .0455, 0), (.024, .003, .024)))]
K.done('toybox', .3)

K = T(.08); K.lathe([(0, .002), (.112, .002), (.126, .008), (.130, .018), (.112, .070), (.104, .080), (.092, .055)], 26, 'legs', LEATHER, mix=0); K.lathe([(.1115, .0745), (.112, .080), (.104, .0865), (.094, .076)], 26, 'trim', LEATHER); K.lathe([(.094, .060), (0, .080)], 12, 'hair', FELT, shade=.8)
for j in range(15): b = j*2.39996; r = .078*np.sqrt((j+.3)/15); K.blob(pol(b, r, .084-.018*(r/.08)**2+.004*rs.rand()), (.0165, .0115, .0165), 'hair', FELT, 6, 3, shade=rs.uniform(.85, 1.2))
def onb_(x, y): r = np.interp(y, [.018, .070], [.130, .112])+.0; b = x/r; return b, r
T_a = [(.036, .000), (.029, .011), (.013, .017), (-.006, .013), (-.024, .003), (-.024, -.003), (-.006, -.013), (.013, -.017), (.029, -.011)]; T_b = [(-.018, .000), (-.030, .008), (-.045, .017), (-.048, .010), (-.042, 0), (-.048, -.010), (-.045, -.017), (-.030, -.008)]
fish = lambda q, h, F, c: np.array([(lambda b, r: pol(b, r+h, .044+y*q))(*onb_(c+(x-c)*q, .044+y*q)) for x, y in F]); [K.sheet([fish(1.0, -.001, F, c), fish(.90, .0050, F, c), fish(0.0, .0070, F, c)], 'trim', LEATHER, out=1) for F, c in ((T_a, .006), (T_b, -.034))]; K.blob(pol(.020/.121, .1265, .0475), .0032, 'dark', LEATHER, 6, 3)
K.done('bowl', .4)

K = T(.06)
for j in range(3):
    o = (.002*(-1)**j, .013*j, .0015*j); K.lathe(([(.064, .003), (.112, .0155), (.1200, .0205), (.114, .0235)]+([(.070, .011), (0, .010)] if j == 2 else [(.09, .017)])) if j else [(0, .001), (.060, .001), (.112, .0155), (.1200, .0205), (.114, .0235), (.09, .017)], 23, 'hat', LEATHER, o, mix=lambda P: (P[:, 1] == .0205)*1.0)
cy = .036; K.lathe([(0, cy), (.026, cy), (.031, cy+.006), (.043, cy+.040), (.045, cy+.077), (.041, cy+.077), (.038, cy+.044), (0, cy+.040)], 18, 'mitt', LEATHER, (-.012, 0, 0)); K.pipe(curve([(.030, cy+.060, 0), (.052, cy+.062, 0), (.058, cy+.040, 0), (.046, cy+.022, 0), (.026, cy+.022, 0)], 8), .0062, 'mitt', LEATHER, 5, up=V(0, 0, 1))
for b in np.arange(8)/8*TAU: q = pol(b, .0448, cy+.052); K.blob(q+V(-.012, 0, 0), (.0060, .0060, .0060), 'trim', LEATHER, 5, 2)
K.done('plates', .3)

# ---------- faces ----------
K = T(.05); EY = .950; EZ = .287
for s_ in (-1, 1):
    a = np.arange(24)/24*TAU; K.pipe(np.stack([s_*.103+.079*np.cos(a), EY+.079*np.sin(a), EZ-.040*((s_*np.cos(a)+.2)/1.2)**2*(s_*np.cos(a) > -.2)-.006*np.sin(a)**2], -1), .0088, 'dark', LEATHER, 4, closed=True, up=V(0, 0, 1))
    K.pipe(curve([(s_*.181, EY+.012, EZ-.040), (s_*.236, EY+.014, .205), (s_*.281, EY+.010, .090), (s_*.292, EY-.004, .010)], 6), .0078, 'dark', LEATHER, 5)
K.pipe(curve([(-.028, EY+.012, EZ+.001), (0, EY+.022, EZ+.006), (.028, EY+.012, EZ+.001)], 5), .0085, 'dark', LEATHER, 5)
def tache(p):
    m = sym(p); d = blend([cap(m, (.010, .866, .268), (.056, .860, .262), .021, .027), cap(m, (.056, .860, .262), (.108, .842, .232), .027, .019), cap(m, (.108, .842, .232), (.142, .862, .205), .019, .006)], .012); return d+.0030*np.sin(m[..., 0]*150-m[..., 1]*170)
K.clay(tache, (-.17, .80, .16), (.17, .90, .31), .0168, 'hair', HAIR, lambda v: head(v), shade=1.0); K.done('dadface')

def party(K, o, d, r, h, slot='scarf', n=12, up=(0, 0, 1)):
    """paper cone with a frill and a pompom"""
    X = frame(o, d, up); g = lambda P: X(P[..., [0, 2, 1]]); T_ = np.linspace(0, 1, 5); K.lathe([(r*(1-.93*t), h*t) for t in T_], n, slot, FELT, xf=g, out=0, mix=np.concatenate([.5+.8*np.cos(np.arange(n)/n*TAU*2-t*7) for t in T_]))
    K.lathe([(r*.93, .006), (r*1.24, -.002), (r*1.20, .012), (r*.92, .022)], n, 'trim', FELT, xf=g, out=0, relief=lambda a, q, y: (q, y+(q > r*1.1)*r*.10*np.cos(a*n/2)))
    c = X(V(0, 0, h+r*.10)); K.blob(c, r*.36, 'mitt', FELT, 8, 5)
def curls(C, r, k): return lambda p: blend([ell(p, c, (q, q*.94, q*.80)) for c, q in zip(C, r)], k)
K = T(.07); K.blob((0, .893, .276), (.046, .044, .043), 'scarf', LEATHER, 12, 7)
C, R_ = [], []                                                                                                 # curls in rows over a soft base
for y, w, z0, z1, n, r in ((.915, .268, .055, .055, 2, .033), (.862, .262, .105, .105, 2, .040), (.806, .238, .155, .175, 2, .046), (.752, .205, .185, .262, 6, .045), (.690, .168, .200, .275, 5, .047), (.630, .120, .215, .280, 4, .045), (.575, .060, .235, .276, 3, .040), (.528, 0, .262, .262, 1, .034)):
    for i, x in enumerate(np.linspace(-w, w, n) if n > 1 else [0]): e = abs(x)/max(w, .01); C.append(V(x, y+.010*(-1)**i-.016*(e if n > 2 else 0), z1+(z0-z1)*e**2)); R_.append(r*(1+.08*np.sin(i*3.1+y*70)))
for s_ in (-1, 1):
    C += [V(s_*.170, .772, .205)]; R_ += [.046]
    for x, y, z, r in ((.040, .862, .272, .029), (.082, .853, .262, .025), (.116, .862, .240, .017)): K.blob((s_*x, y, z), (r, r*.86, r*.8), 'white', SNOW, 8, 5)     # small moustache
base = lambda p: blend([ell(p, (0, .690, .205), (.175, .105, .062)), ell(p, (0, .600, .235), (.085, .085, .046))], .03)
bf = lambda p: su_(curls(C, R_, .016)(p), base(p), .02); K.clay(bf, (-.34, .48, -.02), (.34, .97, .36), .0280, 'white', SNOW, lambda v: head(v)); party(K, (.158, 1.232, .075), (.62, .92, .24), .088, .215); K.done('funny')

exec(compile('\n'.join(open(f'{HERE}/cat.py').read().split('\n')[6:14]), 'cat.py', 'exec'), CATNS := dict(globals())); chead = CATNS['head']
K = T(.05); K.blob((0, .196, .305), (.036, .034, .033), 'scarf', LEATHER, 10, 6)
C = [V(s_*x, y, z) for s_ in (-1, 1) for x, y, z in ((.188, .135, .205), (.150, .096, .240), (.098, .070, .272), (.112, .030, .248), (.058, .012, .282), (.050, -.038, .268))]+[V(0, .058, .298), V(0, -.002, .296), V(0, -.078, .268)]; R_ = [.036, .038, .038, .037, .037, .035]*2+[.036, .036, .028]
K.clay(curls(C, R_, .016), (-.25, -.13, .10), (.25, .21, .36), .0240, 'white', SNOW, lambda v: chead(v)); party(K, project([(.035, .46, .02)], chead)[0][0]+V(.004, .012, 0), (.28, 1, .10), .070, .175); K.done('funnycat')

K = T(.08); BC_ = V(0, .925, -.318); X = frame(BC_, (0, .25, -1))
K.lathe([(np.sin(t)*.088 if 0 < i < 7 else 0, -np.cos(t)*.066) for i, t in enumerate(np.linspace(0, np.pi, 8))], 16, 'hair', HAIR, out=None, relief=lambda a, r, y: (r*(1+.055*np.cos(a*3+y*70)), y), xf=lambda P: X(P[..., [0, 2, 1]])); K.sheet([X(np.stack([.083*q*np.cos(a), .083*q*np.sin(a), np.full(16, z)], -1)) for a in [np.arange(16)/16*TAU] for q, z in ((.92, -.044), (1.10, -.026), (.92, -.008))], 'scarf', FELT, out=1)
for s_, sl in ((-1, 'gold'), (1, 'gold')): p, q = X(V(s_*.030, -.125, .034)), X(V(-s_*.080, .118, .036)); K.pipe([p, q], .0062, 'boots', LEATHER, 6); K.blob(q, .0155, ('mitt', 'gold')[s_ > 0], LEATHER, 8, 5)
K.done('bun')

for k, p in parts.items(): print(k, 'from', p['v'].min(0).round(3), 'to', p['v'].max(0).round(3))
print('all', sum(len(p['f']) for p in parts.values()), 'triangles'); np.savez(sys.argv[1], **{f'{k}_{a}': b for k, p in parts.items() for a, b in p.items()}); print('saved')
