"""petalnet - shared geometry core of the lesson (numpy only, no bpy).

A petal / sepal / ray floret is a cubic B-spline sheet ("net") of NV x NU control points.
Its outline is not the edge of the sheet: a separate "patch" mesh, cut to the petal's
outline in FLAT petal space, rides on the sheet. Blender and Three.js evaluate the same maths.

Spaces
  flat (X, Y)   tile units, 1.0 = species tile size (rose: 0.050 m). X in [-.5,.5], Y in [0,1], claw at Y=0.
                Texture uv of the tile = (X+.5, Y).
  domain (a,b)  [0,1]^2, parameter of the B-spline sheet. a across, b along (claw -> tip).
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

KT, KS = 0.35, 0.55                    # knot densification: across (both edges) / along (tip)

def warp_t(a):  x = 2*np.asarray(a, float)-1; return x*(1+KT*(1-x*x))
def warp_s(b):  b = np.asarray(b, float); return b*(1+KS*(1-b))
_g = np.linspace(-.15, 1.15, 5201)
def unwarp_t(t): return np.interp(t, warp_t(_g[(_g>=-.1)&(_g<=1.1)]), _g[(_g>=-.1)&(_g<=1.1)])
def unwarp_s(s): return np.interp(s, warp_s(_g), _g)

class FlatShape:
    """Flat petal: sheet half-width w(Y) and closed outlines for the variants."""
    def __init__(self, tile, wy, ww, variants):
        self.tile = tile; self._w = PchipInterpolator(wy, ww, extrapolate=True); self.variants = variants
    def w(self, Y): return self._w(np.clip(Y, 0, 1.05))
    def to_domain(self, X, Y):
        return np.clip(unwarp_t(X/self.w(Y)), 0, 1), np.clip(unwarp_s(Y), 0, 1)
    def from_domain(self, a, b):
        Y = warp_s(b); return warp_t(a)*self.w(Y), Y
    def half(self, k, Y, side):
        """outline half width at height Y (side -1 / +1) of variant k"""
        v = self.variants[k]; Ys, Yt, p, sc = v['ys'], v['yt'], v['p'], v['sc']
        base = self.w(Y)*.965*sc
        q = np.clip((Y-Ys)/(Yt-Ys), 0, 1)
        r = np.where(Y > Ys, (1-q**p)**(1/p), 1.)
        wob = 1+v['wob']*np.sin(Y*v['f'][0]+v['ph'][0]+side*1.3)+.5*v['wob']*np.sin(Y*v['f'][1]+v['ph'][1]*side)
        return base*r*np.where(Y > .15, wob, 1)
    def outline(self, k, n=900):
        """closed outline polyline (n,2) from claw-right up, over the tip, down to claw-left"""
        v = self.variants[k]; m = 1500
        th = np.linspace(0, np.pi/2, m)
        Ys, Yt = v['ys'], v['yt']
        Yl = np.linspace(0, Ys, m); Yu = Ys+(Yt-Ys)*np.sin(th)
        Y = np.r_[Yl, Yu[1:]]
        R = np.c_[self.half(k, Y, 1), Y]; L = np.c_[-self.half(k, Y, -1), Y]
        P = np.r_[R, L[::-1][1:]]
        # apex: small point (+) or notch (-), and nicks
        X = P[:, 0]
        top = np.clip((P[:, 1]-Ys)/(Yt-Ys), 0, 1)**2
        P[:, 1] += top*(v['apex']*np.exp(-((X-v['ax'])/.055)**2))
        P[:, 1] += top*v['wave']*np.sin(X*v['wf']+v['ph'][0])
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; u = d/d[-1]
        for (c, wid, dep) in v['nicks']:               # nick: position along outline 0..1, half width, depth
            g = np.exp(-np.abs((u-c)/wid)**1.6)
            C = np.array([0, .55]); D = C-P; D /= np.linalg.norm(D, axis=1)[:, None]
            P = P+D*(dep*g)[:, None]
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        uu = np.linspace(0, d[-1], n)
        return np.c_[np.interp(uu, d, P[:, 0]), np.interp(uu, d, P[:, 1])]
    def patch_grid(self, k, nu, nv, dens=.62):
        """Coons grid (nv,nu,2) of flat coords whose border lies exactly on the outline; denser to the rim."""
        O = self.outline(k, 4001); d = np.linspace(0, 1, 4001)
        # shoulders: where the outline direction has turned 45 deg
        T = np.gradient(O, axis=0); ang = np.unwrap(np.arctan2(T[:, 1], T[:, 0]))
        ka = np.ones(121)/121; ang = np.convolve(np.pad(ang, 60, 'edge'), ka, 'valid')
        half = 2000
        i1 = 800+np.argmin(np.abs(ang[800:half]-np.pi*.75)); i2 = half+np.argmin(np.abs(ang[half:3200]-np.pi*1.25))
        def cut(i, j, m, sp):
            u = np.interp(sp, [0, 1], [i, j]); return np.c_[np.interp(u, np.arange(4001), O[:, 0]), np.interp(u, np.arange(4001), O[:, 1])]
        x = np.linspace(-1, 1, nu); cu = (x*(1+.5*dens*(1-x*x))+1)/2
        y = np.linspace(0, 1, nv);  rv = y*(1+dens*(1-y))
        right = cut(0, i1, nv, rv); left = cut(4000, i2, nv, rv)
        top = cut(i2, i1, nu, cu)
        bot = np.c_[np.interp(cu, [0, 1], [O[-1, 0], O[0, 0]]), np.zeros(nu)]
        U = cu[None, :, None]; V = rv[:, None, None]
        G = (1-U)*left[:, None]+U*right[:, None]+(1-V)*bot[None]+V*top[None]
        G -= (1-U)*(1-V)*bot[0]+U*(1-V)*bot[-1]+(1-U)*V*top[0]+U*V*top[-1]
        return G

ROSE = FlatShape(.050,
    [0, .08, .22, .42, .62, .80, 1.05], [.115, .15, .245, .385, .47, .49, .475],
    [dict(ys=.60, yt=.965, p=2.35, sc=1.00, wob=.012, f=(9, 23), ph=(.4, 1.1), apex=.018, ax=.02, wave=.004, wf=22, nicks=[(.62, .006, .010)]),
     dict(ys=.58, yt=.955, p=2.15, sc=.985, wob=.016, f=(11, 19), ph=(2.1, .3), apex=-.022, ax=-.03, wave=.008, wf=24, nicks=[(.40, .009, .012)]),
     dict(ys=.62, yt=.975, p=2.60, sc=1.00, wob=.018, f=(8, 27), ph=(4.0, 2.2), apex=.010, ax=.07, wave=.007, wf=26, nicks=[(.545, .005, .016), (.70, .012, .010)]),
     dict(ys=.55, yt=.970, p=1.95, sc=.90, wob=.014, f=(10, 21), ph=(5.2, .9), apex=.026, ax=-.01, wave=.005, wf=28, nicks=[])])

# ---------- B-spline ----------
def basis(x, N, deriv=False):
    """matrix (len(x), N): uniform cubic B-spline on [0,1] with N control points"""
    x = np.asarray(x, float).ravel(); g = x*(N-3); i = np.clip(np.floor(g), 0, N-4).astype(int); f = g-i
    if not deriv: w = [(1-f)**3/6, (3*f**3-6*f*f+4)/6, (-3*f**3+3*f*f+3*f+1)/6, f**3/6]
    else: w = [-(1-f)**2/2*(N-3), (9*f*f-12*f)/6*(N-3), (-9*f*f+6*f+3)/6*(N-3), f*f/2*(N-3)]
    M = np.zeros((len(x), N)); r = np.arange(len(x))
    for k in range(4): M[r, i+k] += w[k]
    return M

def fit_net(P, a, b, NU, NV, lam=1e-6):
    """P (len(b),len(a),3) sampled on the domain grid -> control net (NV,NU,3), least squares"""
    def pinv(M):
        N = M.shape[1]; D = np.diff(np.eye(N), 2, axis=0); return np.linalg.solve(M.T@M+lam*len(M)*D.T@D, M.T)
    A, B = pinv(basis(a, NU)), pinv(basis(b, NV))
    return np.einsum('vj,uk,jkc->vuc', B, A, P)

def eval_net(net, a, b, normals=False):
    """net (...,NV,NU,3) at scattered (a,b) arrays of equal shape -> (...,n,3)"""
    NV, NU = net.shape[-3:-1]; a = np.ravel(a); b = np.ravel(b)
    A, B = basis(a, NU), basis(b, NV)
    P = np.einsum('nv,nu,...vuc->...nc', B, A, net, optimize=True)
    if not normals: return P
    du = np.einsum('nv,nu,...vuc->...nc', B, basis(a, NU, True), net, optimize=True)
    dv = np.einsum('nv,nu,...vuc->...nc', basis(b, NV, True), A, net, optimize=True)
    n = np.cross(du, dv); n /= np.linalg.norm(n, axis=-1, keepdims=True)+1e-20   # +n = adaxial (inner/upper) side
    return P, n
