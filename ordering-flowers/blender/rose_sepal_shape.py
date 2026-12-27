"""rose_sepal_shape - flat shape of the rose sepal, compatible with petalnet (numpy only).

ROSE_SEPAL is a petalnet.FlatShape (tile 0.036 m).  Variants: 0 = plain ("beardless brother"),
1 = "bearded brother" with three narrow side lobes (two on the right, one on the left).
The sheet (domain a,b) is wider than the green body, so lobes and glandular hairs ride on it too.

  ROSE_SEPAL.outline(k)        closed outline incl. lobes, flat tile units (what the textures are painted on)
  ROSE_SEPAL.patch_grid(k,nu,nv)   (nv,nu,2) grid of the body only (no lobes, no hairs)
  ROSE_SEPAL.shell(k)          drop-in for patches.shell(): body + lobes + hairs as dom, lit, uv, h, flat, index
  ROSE_SEPAL.patch_mesh(k,...)     complete closed real-time mesh: body + lobes + rim + glandular hairs
      flat (n,2)  flat coords;  ab (n,2) domain;  h (n) signed offset along the sheet normal in metres
      side (n)    0 upper/adaxial, 1 lower/abaxial, 2 rim, 3 hair;  tri (m,3)
      surface point = P(a,b) + n(a,b)*h        (+n = adaxial = inner side, winding is outward)
"""
import os, sys
import numpy as np
from scipy.interpolate import PchipInterpolator
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from petalnet import FlatShape

TILE = .036
BY = [0,    .04,  .10,  .17,  .25,  .35,  .47,  .60,  .72,  .82,  .90,  .955, .985]
BW = [[.082, .098, .122, .147, .160, .154, .125, .084, .048, .026, .0170, .0085, .0006],
      [.082, .100, .126, .150, .163, .155, .121, .079, .046, .028, .0200, .0095, .0006]]
# lobes: side, Y root low, Y root high, tip (X,Y), bend, fullness (half width in the middle)
TOP = BY[-1]
ROW = lambda y: TOP*(y*.9+.1*y*y)                   # patch_grid row parameter -> Y (the same for every resolution)
# lobes: side, first and last root row of the 33-row grid, tip (X,Y), bend, fullness
_L = [[], [(+1, 12, 14, (.194, .575), .006, .0125), (+1, 17, 19, (.156, .690), .005, .0095), (-1, 14, 16, (-.188, .620), -.006, .0120)]]
LOBES = [[(s, ROW(a/32), ROW(b/32), t, c, f) for s, a, b, t, c, f in L] for L in _L]

class SepalShape(FlatShape):
    def __init__(self):
        super().__init__(TILE, [0, .08, .20, .35, .50, .62, .75, .88, 1.05],
                               [.120, .152, .205, .232, .230, .205, .145, .090, .064], BW)
        self._b = [PchipInterpolator(BY, w, extrapolate=True) for w in BW]
        self.top = BY[-1]
    def half(self, k, Y, side):
        Y = np.asarray(Y, float)
        wob = 1+.022*np.sin(Y*21+k*2.1+side*1.7)+.012*np.sin(Y*47+k+side*.6)
        return np.maximum(self._b[k](np.clip(Y, 0, self.top)), 0)*wob*(1+.03*side*np.sin(5*Y+k))
    def lobe(self, k, i, n=24):
        """two edges (n,2) of lobe i, both root -> tip: (lower/outer edge, upper/inner edge), cubic Beziers"""
        s, y0, y1, tip, bend, full = LOBES[k][i]
        A = np.array([s*self.half(k, y0, s), y0]); B = np.array([s*self.half(k, y1, s), y1]); T = np.array(tip)
        M = (A+B)/2; d = T-M; c = np.array([d[1], -d[0]])*s; c = c/np.hypot(*c)       # c points away from the axis
        u = np.linspace(0, 1, n)[:, None]
        bz = lambda p, q, r, t: (1-u)**3*p+3*u*(1-u)**2*q+3*u*u*(1-u)*r+u**3*t
        lo = bz(A, A+d*.30+c*(full*1.1+.004), M+d*.72+c*(full*.75+bend*s), T)
        hi = bz(B, B+d*.16+c*.006, M+d*.66-c*(full*.55-bend*s), T)
        return lo, hi
    def outline(self, k, n=900):
        P = []
        for s in (1, -1):
            Y = np.linspace(0, self.top, 1600)
            E = np.c_[s*self.half(k, Y, s), Y]
            for i, L in sorted([(i, l) for i, l in enumerate(LOBES[k]) if l[0] == s], key=lambda t: -t[1][1]):
                lo, hi = self.lobe(k, i, 80)
                a = np.searchsorted(E[:, 1], L[1]); b = np.searchsorted(E[:, 1], L[2])
                E = np.r_[E[:a], lo, hi[::-1], E[b:]]
            P.append(E)
        P = np.r_[P[0], P[1][::-1]]
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; uu = np.linspace(0, d[-1], n)
        return np.c_[np.interp(uu, d, P[:, 0]), np.interp(uu, d, P[:, 1])]
    def rows(self, k, nv): return ROW(np.linspace(0, 1, nv))
    def patch_grid(self, k, nu, nv, dens=.35):
        Y = self.rows(k, nv); x = np.linspace(-1, 1, nu); x = x*(1+dens*(1-x*x))
        R, L = self.half(k, Y, 1), self.half(k, Y, -1)
        X = np.where(x[None] > 0, x[None]*R[:, None], x[None]*L[:, None])
        return np.dstack([X, np.repeat(Y[:, None], nu, 1)])

    def thickness(self, d, Y):
        """half thickness [m]: d = distance to the edge in tile units"""
        c = np.clip(d*self.tile/.0016, 0, 1)
        return (.00005+.00013*c*c*(3-2*c))*(1+.5*np.clip(1-Y/.15, 0, 1))

    def patch_mesh(self, k, nu=13, nv=33, lobe_rows=9, hairs=46, seed=5):
        rng = np.random.default_rng(seed+k)
        G = self.patch_grid(k, nu, nv); Yr = G[:, 0, 1]
        flat, dist, grids = [], [], []                      # list of grids with outward edges
        def add_grid(g, d, edges): grids.append((len(flat), g, d, edges)); flat.append(g)
        xb = np.minimum(G[:, :, 0]-G[:, :1, 0], G[:, -1:, 0]-G[:, :, 0]); add_grid(G, np.minimum(xb, (self.top-G[..., 1])*.5), 'body')
        for i, L in enumerate(LOBES[k]):
            lo, hi = self.lobe(k, i, lobe_rows)
            j0, j1 = [int(np.argmin(np.abs(Yr-t))) for t in L[1:3]]
            col = nu-1 if L[0] > 0 else 0
            root = G[j0:j1+1, col]; m = len(root)
            t = np.linspace(0, 1, m)[None, :, None]
            g = lo[:, None]*(1-t)+hi[:, None]*t; g[0] = root
            wd = np.minimum(np.hypot(*(g-g[:, :1]).transpose(2, 0, 1)), np.hypot(*(g-g[:, -1:]).transpose(2, 0, 1)))
            if L[0] < 0: g = g[:, ::-1]; wd = wd[:, ::-1]    # keep the same handedness for the winding
            add_grid(g, wd, 'lobe')
        F, H, S, T = [], [], [], []; n = 0
        for (_, g, d, kind) in grids:
            nr, nc = g.shape[:2]; idx = np.arange(nr*nc).reshape(nr, nc)
            fl = g.reshape(-1, 2); hh = self.thickness(np.maximum(d, 0), g[..., 1]).ravel()
            if kind == 'lobe': hh = np.minimum(hh, .00011)
            a, b, c, e = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
            top = np.r_[np.c_[a, b, c], np.c_[a, c, e]]
            v = fl[top]; ar = np.cross(np.c_[v[:, 1]-v[:, 0], np.zeros(len(v))], np.c_[v[:, 2]-v[:, 0], np.zeros(len(v))])[:, 2]
            top[ar < 0] = top[ar < 0][:, [0, 2, 1]]; top = top[np.abs(ar) > 1e-9]
            F += [fl, fl]; H += [hh, -hh]; S += [np.zeros(len(fl)), np.ones(len(fl))]
            T += [top+n, top[:, [0, 2, 1]]+n+len(fl)]
            rims = [idx[:, -1], idx[::-1, 0]] if kind == 'body' else [idx[:, -1], idx[::-1, 0]]
            m0 = n+2*len(fl)
            for r in rims:
                q = len(r); F += [fl[r], fl[r]]; H += [hh[r], -hh[r]]; S += [np.full(2*q, 2)]
                i0 = m0+np.arange(q-1); i1 = i0+1
                flip = -1 if kind == 'lobe' and g[0, 0, 0] < 0 and False else 1
                t = np.r_[np.c_[i0, i0+q, i1+q], np.c_[i0, i1+q, i1]]
                T.append(t[:, ::flip]); m0 += 2*q
            n = m0
        # glandular hairs: slim triangle with a tiny lozenge head, two crossed blades would be overkill
        O = self.outline(k, 2400); per = rng.uniform(.10, .90, hairs); per = np.sort(per)
        for u in per:
            i = int(u*2399); p = O[i]
            if p[1] < .06: continue
            t = O[min(i+3, 2399)]-O[max(i-3, 0)]; t /= np.hypot(*t)+1e-12; nrm = np.array([t[1], -t[0]])
            dr = nrm+np.array([0, rng.uniform(.0, .7)]); dr /= np.hypot(*dr); sd = np.array([dr[1], -dr[0]])
            L = rng.uniform(.011, .021); w = .0013; r = rng.uniform(.0019, .0027); off = rng.uniform(-.00035, .00035)
            q = [p-sd*w-dr*.004, p+sd*w-dr*.004, p+dr*L-sd*w*.45, p+dr*L+sd*w*.45,
                 p+dr*(L+r)-sd*r, p+dr*(L+r)+sd*r, p+dr*(L+2.2*r)]
            F.append(np.array(q)); H.append(np.array([0, 0, .6, .6, 1, 1, 1])*off); S.append(np.full(7, 3))
            T.append(np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4], [4, 5, 6]])+n); n += 7
        F = np.vstack(F); a, b = self.to_domain(F[:, 0], F[:, 1])
        return dict(flat=F, ab=np.c_[a, b], h=np.concatenate(H), side=np.concatenate(S).astype(np.int8), tri=np.vstack(T).astype(np.int32))

    def shell(self, k, nu=13, nv=33, core=.22e-3, hairs=46):
        """same dict as patches.shell(), but complete: body + lobes + glandular hairs.
        pos = P(dom)+n*h*core;  uv = tile coords (X+.5, Y), already pointing at the hair strip of the atlas for the hairs"""
        from rose_leaf_tex import sepal_rect, uv_strip
        m = self.patch_mesh(k, nu, nv, hairs=hairs); f, sd = m['flat'], m['side']; uv = np.c_[f[:, 0]+.5, f[:, 1]]; x, y, w, h = sepal_rect(k); j = np.where(sd == 3)[0]
        q = uv_strip('HAIR', np.tile([.05, .05, .5, .5, .9, .9, .95], len(j)//7), np.full(len(j), .5)); uv[j] = np.c_[(q[:, 0]-x)/w, (q[:, 1]-y)/h]
        # light grid coords (c, r) of patch_grid; lobes and hairs take the light of the nearest edge of the body
        hw = np.where(f[:, 0] > 0, self.half(k, f[:, 1], 1), self.half(k, f[:, 1], -1)); g = np.linspace(-1, 1, 801); t = np.interp(f[:, 0]/np.maximum(hw, 1e-4), g*(1+.35*(1-g*g)), g)
        yy = np.linspace(0, 1, 801); r = np.interp(f[:, 1], ROW(yy), yy); hh = m['h']/.00018
        return dict(dom=m['ab'].astype(np.float32), lit=np.c_[np.clip(t*.5+.5, 0, 1), np.clip(r, 0, 1)].astype(np.float32), uv=uv.astype(np.float32), h=hh.astype(np.float32), flat=f, index=m['tri'].astype(np.uint32))

ROSE_SEPAL = SepalShape()

if __name__ == '__main__':
    for k in (0, 1):
        m = ROSE_SEPAL.patch_mesh(k); print(k, {a: v.shape for a, v in m.items()}, m['ab'].min(0), m['ab'].max(0))
