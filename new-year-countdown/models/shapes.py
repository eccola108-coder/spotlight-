"""Soft sculpting: smooth blended shapes (signed distances -> marching cubes), tubes and balls. Used by cat.py and kids.py.
Axes: x right (as we see the figure), y up, z towards the viewer; metres."""
import numpy as np
from skimage.measure import marching_cubes
V = lambda *a: np.array(a, 'f8')

def ell(p, c, r):
    q = (p-V(*c)); r = V(*r); k0 = np.linalg.norm(q/r, axis=-1); k1 = np.linalg.norm(q/(r*r), axis=-1); return k0*(k0-1)/np.maximum(k1, 1e-9)
def cap(p, a, b, ra, rb):
    a, b = V(*a), V(*b); pa, ba = p-a, b-a; h = np.clip((pa@ba)/(ba@ba), 0, 1); return np.linalg.norm(pa-h[..., None]*ba, axis=-1)-(ra+(rb-ra)*h)
def su(*d):
    k = d[-1]; r = d[0]
    for x in d[1:-1]: h = np.clip(.5+.5*(x-r)/k, 0, 1); r = x*(1-h)+r*h-k*h*(1-h)*1.0; r = np.minimum(r, x) if k <= 0 else r
    return r
def su_(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
def blend(ds, k):
    r = ds[0]
    for d in ds[1:]: r = su_(r, d, k)
    return r
mir = lambda f, p: np.minimum(f(p), f(p*V(-1, 1, 1)))
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

def curve(P, n=60):
    P = np.array(P, 'f8'); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
    for i in range(1, len(P)-2):
        for t in np.linspace(0, 1, n//(len(P)-3), endpoint=False): a, b, c, d = P[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(out+[P[-2]])
def grid(f, lo, hi, h):
    ax = [np.arange(a, b+h, h) for a, b in zip(lo, hi)]; X = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(X.astype('f8')); v, fa, _, _ = marching_cubes(d, 0, spacing=(h,)*3); v += V(*lo)
    e = h*.5; g = np.stack([f(v+V(*o)*e)-f(v-V(*o)*e) for o in np.eye(3)], -1); g /= np.linalg.norm(g, axis=1, keepdims=True)+1e-12; v -= g*f(v)[:, None]*.8
    a = np.cross(v[fa[:, 1]]-v[fa[:, 0]], v[fa[:, 2]]-v[fa[:, 0]]); fl = (a*g[fa[:, 0]]).sum(1) < 0; fa[fl] = fa[fl][:, ::-1]; ok = np.linalg.norm(a, axis=1) > 1e-9; return v, g, fa[ok]

L_ = lambda h: np.array([((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4)])
def lerp(a, b, t): return a+(b-a)*t[:, None]
def noise(p, f, s): q = p*f; return np.sin(q[:, 0]*1.7+s+1.3*np.sin(q[:, 1]*1.1+s*2))*np.cos(q[:, 2]*1.4-s+1.1*np.sin(q[:, 0]*.9))
def ao(v, n, f, k=1.5):
    o = 0
    for i, t in enumerate((.015, .035, .07, .13, .22)): o = o+np.maximum(0, t-np.minimum(f(v+n*t), t))/t*(.32, .26, .2, .14, .08)[i]
    return np.clip(1-k*o, .12, 1).astype('f4')
def project(p, f, it=8):
    p = np.array(p, 'f8')
    for _ in range(it): e = .004; g = np.stack([f(p+V(*o)*e)-f(p-V(*o)*e) for o in np.eye(3)], -1); g /= np.linalg.norm(g, axis=1, keepdims=True)+1e-12; p -= g*f(p)[:, None]
    return p, g
class Mesh:
    def __init__(s): s.v = []; s.n = []; s.f = []; s.c = []; s.uv = []; s.k = 0
    def add(s, v, n, f, c, uv=None): s.v.append(v); s.n.append(n); s.f.append(np.array(f)+s.k); s.c.append(np.repeat(np.array(c, 'f8')[None], len(v), 0) if np.ndim(c) == 1 else c); s.uv.append(np.zeros((len(v), 2)) if uv is None else uv); s.k += len(v)
    def tube(s, P, r, c, m=8, flat=1.0, up=None, rad=None, closed=False, vscale=1, across=None):
        P = np.array(P, 'f8'); n = len(P); T = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0)-np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True)+1e-12; up = np.cross(P-P.mean(0), T).sum(0) if closed and up is None and np.abs(T[:, 1]).max() > .98 else up; U = np.cross(T, V(0, 1, 0) if up is None else up) if across is None else np.repeat(V(*across)[None], n, 0); U /= np.linalg.norm(U, axis=1, keepdims=True)+1e-12; W = np.cross(U, T); a = np.linspace(0, 2*np.pi, m, endpoint=False if closed or True else True)
        R = np.array([rad(t) if rad else 1 for t in np.linspace(0, 1, n)])*r; N = U[:, None]*np.cos(a)[None, :, None]+W[:, None]*np.sin(a)[None, :, None]*(1/flat); vv = P[:, None]+(U[:, None]*np.cos(a)[None, :, None]+W[:, None]*np.sin(a)[None, :, None]*flat)*R[:, None, None]; N /= np.linalg.norm(N, axis=2, keepdims=True)
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); uv = np.stack(np.broadcast_arrays(L[:, None]*vscale, (a/(2*np.pi)*2*np.pi*r)[None]*vscale), -1); q = []
        for i in range(n if closed else n-1):
            for j in range(m): i2, j2 = (i+1) % n, (j+1) % m; q += [(i*m+j, i*m+j2, i2*m+j2), (i*m+j, i2*m+j2, i2*m+j)]
        vv = vv.reshape(-1, 3); N = N.reshape(-1, 3); uv = uv.reshape(-1, 2); t = np.array(q); k = np.cross(vv[t[:, 1]]-vv[t[:, 0]], vv[t[:, 2]]-vv[t[:, 0]]); fl = (k*N[t[:, 0]]).sum(1) < 0; t[fl] = t[fl][:, ::-1]
        if not closed:
            for e, sg in ((0, -1), (n-1, 1)): b = len(vv); vv = np.vstack([vv, P[e]+T[e]*sg*R[e]*.5]); N = np.vstack([N, T[e]*sg]); uv = np.vstack([uv, uv[e*m]]); ring = [e*m+j for j in range(m)]; tt = np.array([(b, ring[j], ring[(j+1) % m]) for j in range(m)]); k = np.cross(vv[tt[:, 1]]-vv[tt[:, 0]], vv[tt[:, 2]]-vv[tt[:, 0]]); fl = (k@(T[e]*sg)) < 0; tt[fl] = tt[fl][:, ::-1]; t = np.vstack([t, tt])
        s.add(vv, N, t, c, uv)
    def ball(s, c0, r, c, m=16):
        a = np.linspace(0, 2*np.pi, m*2, endpoint=False); b = np.linspace(0, np.pi, m+1); A, B = np.meshgrid(a, b); q = np.stack([np.sin(B)*np.cos(A), np.cos(B), np.sin(B)*np.sin(A)], -1).reshape(-1, 3); r = V(*r); n = q/r; n /= np.linalg.norm(n, axis=1, keepdims=True); t = []
        for i in range(m):
            for j in range(m*2): j2 = (j+1) % (m*2); t += [(i*m*2+j, i*m*2+j2, (i+1)*m*2+j2), (i*m*2+j, (i+1)*m*2+j2, (i+1)*m*2+j)]
        s.add(q*r+V(*c0), n, t, c, q[:, :2])
    def all(s): return np.vstack(s.v), np.vstack(s.n), np.vstack(s.f), np.vstack(s.c), np.vstack(s.uv).astype('f4')

