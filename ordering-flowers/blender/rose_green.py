"""rose_green - everything green on the rose: hip, stem with thorns, three compound leaves, sepal net.

    nice -n 10 /home/user/of-work/venv/bin/python blender/rose_leaf_tex.py      # first: textures and leaflet data
    nice -n 10 /home/user/of-work/venv/bin/python blender/rose_green.py         # meshes, sepals, AO bake, GLB, .blend (about 3 min)
        --noao   skip the ambient occlusion bake      --noblend  skip the high-poly version / .blend      --keepsepals  use the existing rose_sepals.npz

Outputs in /home/user/of-work/build: rose_green.glb (Y up), rose_green.blend, rose_sepals.npz (see rose_sepals.py).
Bloom frame: origin = centre of the receptacle top, +Z = flower axis, metres.  Previews: blender/rose_green_preview.py

GLB: meshes hip, stem, leaf_1..3; materials rose_leaf_front / rose_leaf_back (names only, no images inside)
  TEXCOORD_0 atlas uv, COLOR_0 (AO, 1, 1), _side +1 upper / -1 lower face, _tint vec3 colour of the single leaflet around 1
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rose_leaf_tex as T
from rose_leaf_tex import uv, uv_strip, BUILD, CACHE, STEM_R, THORNS, NODES, SEAM, LEAF, smooth
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree

# The hero rose nods towards the camera (web/views.json: tiltX 26, tiltY -6).  The plant is static in the bloom frame, so
# stem and leaves are grown for THAT pose: below the neck the stem turns back to the vertical and leaves know the true up / light.
_x, _y = np.radians(26), np.radians(-6)
HERO = np.array([[1, 0, 0], [0, np.cos(_x), -np.sin(_x)], [0, np.sin(_x), np.cos(_x)]])@np.array([[np.cos(_y), 0, np.sin(_y)], [0, 1, 0], [-np.sin(_y), 0, np.cos(_y)]])
W2B = HERO.T                                        # room direction -> bloom frame
UP = W2B@np.array([0, 0, 1.]); LIGHT = W2B@(np.array([-.78, .46, .42])/np.linalg.norm([-.78, .46, .42]))              # up; towards the window
FRONT = W2B@(np.array([-.20, -.93, .30])/1.0)      # towards the shop front / camera
nrm = lambda v: v/(np.linalg.norm(v, axis=-1, keepdims=True)+1e-20)

class Mesh:
    """growing mesh with per-vertex uv, normal, side and tint; mat 0 = rose_leaf_front, 1 = rose_leaf_back"""
    def __init__(s): s.v, s.t, s.uv, s.n, s.m, s.sd, s.ti, s.c, s.tint = [], [], [], [], [], [], [], 0, (1, 1, 1)
    def add(s, v, t, uv, n, mat=0):
        t = np.asarray(t, int); s.v.append(np.asarray(v, float)); s.uv.append(np.asarray(uv, float)); s.n.append(nrm(np.asarray(n, float))); s.t.append(t+s.c); s.m.append(np.full(len(t), mat)); s.c += len(v)
        s.sd.append(np.full(len(v), 1.-2*mat)); s.ti.append(np.tile(np.asarray(s.tint, float), (len(v), 1)))
    def done(s): return dict(v=np.vstack(s.v), t=np.vstack(s.t), uv=np.vstack(s.uv), n=np.vstack(s.n), m=np.concatenate(s.m), side=np.concatenate(s.sd), tint=np.vstack(s.ti))

def grid_tris(nr, nc, flip=False):
    i = np.arange(nr*nc).reshape(nr, nc); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    t = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; return t[:, ::-1] if flip else t
def mesh_normals(v, t, weld=None):
    """angle weighted vertex normals; weld: index of the first vertex at the same place (for uv seams)"""
    p = v[t]; e = [p[:, (i+1) % 3]-p[:, i] for i in range(3)]; fn = nrm(np.cross(e[0], -e[2])); n = np.zeros_like(v); w = np.arange(len(v)) if weld is None else weld
    for i in range(3): a = np.arccos(np.clip((nrm(e[i])*nrm(-e[i-1])).sum(1), -1, 1)); np.add.at(n, w[t[:, i]], fn*a[:, None])
    return nrm(n[w])
def cdt(pts, loops, lines=(), eps=1e-6):
    """constrained Delaunay, inside of the closed loops; pts keep their index"""
    from mathutils.geometry import delaunay_2d_cdt
    E = [(a, b) for L in loops for a, b in zip(L, np.r_[L[1:], L[0]])]+[(a, b) for L in lines for a, b in zip(L[:-1], L[1:])]
    V, _, F, ov, _, _ = delaunay_2d_cdt([tuple(map(float, p)) for p in pts], [tuple(map(int, e)) for e in E], [], 1, eps)
    mp = np.array([o[0] if len(o) else -1 for o in ov]); F = mp[np.array([f for f in F])]; F = F[(F >= 0).all(1)]
    a = pts[F[:, 1]]-pts[F[:, 0]]; b = pts[F[:, 2]]-pts[F[:, 0]]; s = a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0]; F[s < 0] = F[s < 0][:, ::-1]; return F[np.abs(s) > 1e-14]

# ================================================================== hip
HIP_Z = [0, -.0006, -.0014, -.0023, -.0032, -.0042, -.0055, -.0070, -.0085, -.0098, -.0109, -.0118, -.0128]
HIP_R = [.00700, .00702, .00640, .00500, .00415, .00425, .00456, .00468, .00440, .00380, .00312, .00262, .00236]
_hr = PchipInterpolator(-np.array(HIP_Z), HIP_R)
def hip_radius(z, phi=0):
    return _hr(-np.asarray(z))*(1+.018*np.cos(5*phi+.4)*smooth(-.003, 0, z)+.022*np.cos(2*phi+1)*np.exp(-((z+.007)/.003)**2)+.010*np.sin(3*phi)*smooth(-.0128, -.010, z))
def build_hip(nseg=30, st=None):
    M = Mesh(); st = st or Stem(); q = np.linspace(0, 1, 24); z = np.interp(q, np.linspace(0, 1, len(HIP_Z)), HIP_Z); ph = np.linspace(0, 2*np.pi, nseg+1)
    Z, PH = np.meshgrid(z, ph, indexing='ij'); 
    def f(Z, PH):                                                     # the lower end takes over the exact section of the stem
        R = hip_radius(Z, PH); k = smooth(-.0106, HIP_Z[-1]+.0004, Z); R = R+(st.radius(np.zeros_like(Z), PH)*(1+.0)-R)*k; return np.stack([R*np.cos(PH), R*np.sin(PH), Z], -1)
    e = 1e-5; Zc = np.clip(Z, -.0126, -e); n = np.cross(f(Zc, PH+1e-3)-f(Zc, PH-1e-3), f(Zc+e, PH)-f(Zc-e, PH))
    M.add(f(Z, PH).reshape(-1, 3), grid_tris(len(z), nseg+1, True), uv_strip('HIP', PH.ravel()/(2*np.pi), (1-np.repeat(q[:, None], nseg+1, 1)).ravel()), n.reshape(-1, 3))
    r = hip_radius(0, ph[:-1]); c = np.r_[np.c_[r*np.cos(ph[:-1]), r*np.sin(ph[:-1]), 0*r], [[0, 0, 0]]]; i = np.arange(nseg)       # top disc, always under the petals
    M.add(c, np.c_[i, (i+1) % nseg, np.full(nseg, nseg)], uv_strip('HIP', np.r_[ph[:-1]/(2*np.pi), .5], np.full(nseg+1, .98)), np.tile(UP, (nseg+1, 1)))
    return M

# ================================================================== stem
S_END = .2572
class Stem:
    def __init__(s):
        st = np.linspace(0, .27, 3000); d0 = HERO@np.array([0, 0, -1.]); k = smooth(-.012, .085, st)[:, None]                # room frame: neck -> vertical, then a slow S
        lean = np.stack([-.05+.20*np.sin(st*19+.1)*smooth(.02, .10, st), .075-.15*smooth(.07, .25, st), -np.ones_like(st)], -1); D = nrm(d0*(1-k)+lean*k)@HERO; P = None
        for nd in NODES:                                                                                        # slight zigzag at the nodes
            k = smooth(nd['s']-.006, nd['s']+.006, st)-smooth(nd['s']+.004, nd['s']+.075, st); D = D+.105*k[:, None]*(W2B@np.array([np.cos(nd['az']), np.sin(nd['az']), 0]))
        D = nrm(D); p0 = np.array([0, 0, -.0125]); P = np.r_[[p0], p0+np.cumsum(.5*(D[1:]+D[:-1])*np.diff(st)[:, None], 0)]
        s.st, s.P, s.D = st, P, D
    def c(s, q): return np.stack([np.interp(q, s.st, s.P[:, i]) for i in range(3)], -1)
    def d(s, q): return nrm(np.stack([np.interp(q, s.st, s.D[:, i]) for i in range(3)], -1))
    def frame(s, q):
        t = s.d(q); ex = nrm(np.array([1., 0, 0])-t[..., :1]*t); ey = nrm(np.array([0, 1., 0])-t[..., 1:2]*t-(np.array([0, 1., 0])*ex).sum(-1, keepdims=True)*ex); return t, ex, ey
    def radius(s, q, phi):
        r = STEM_R(np.clip(q, 0, .27)); r = r*(1+.030*np.cos(3*phi+36*q)+.018*np.cos(5*phi+1.3-22*q)+.014*np.sin(q*160)+.010*np.sin(q*410+phi)*np.sin(2*phi))
        for nd in NODES:
            a = .5+.5*np.cos(phi-nd['az']); d = (q-nd['s'])*1000; r = r*(1+.13*np.exp(-(d/4.2)**2)+.30*a**2*np.exp(-((d-1.0)/3.2)**2)); r = r+.0012*a**7*np.exp(-((d+4.0)/1.7)**2)         # cushion + bud in the axil
        return np.where(q < .006, r*(1-.02*(1-q/.006)), r)
    def surf(s, q, phi):
        t, ex, ey = s.frame(q); return s.c(q)+(ex*np.cos(phi)[..., None]+ey*np.sin(phi)[..., None])*s.radius(q, phi)[..., None]
    def dirs(s, q, phi): t, ex, ey = s.frame(q); return ex*np.cos(phi)+ey*np.sin(phi), t

RHO = [1.0, .90, .79, .68, .57, .46, .355, .25, .14]                      # rings of a thorn on its footprint
def build_stem(st, nseg=16, dense=1):
    M = Mesh(); ns = nseg*dense; cut = lambda ph: S_END+.0034*np.cos(ph-.9); w = 2*np.pi; K = 2.6      # K: the plane is squeezed along s so that long cells are Delaunay
    rows = np.unique(np.r_[np.linspace(0, .250, 64*dense), *[nd['s']+np.linspace(-.007, .006, 9*dense) for nd in NODES]]); rows = rows[np.r_[True, np.diff(rows) > .0011/dense]]
    ph = np.linspace(SEAM, SEAM+w, ns+1); P = np.array([(a, q, 0, 0) for q in rows for a in ph]+[(a, cut(a), 0, 0) for a in ph]); keep = np.ones(len(P), bool); edge = (np.abs(P[:, 0]-SEAM) < 1e-9) | (np.abs(P[:, 0]-SEAM-w) < 1e-9)
    for th in THORNS:
        az = (th[1]-SEAM) % w+SEAM; e = np.hypot((P[:, 1]-th[0])/(th[3]*1.18+.0006), (P[:, 0]-az)/(th[4]/STEM_R(th[0])*1.12+.10)); keep &= (e > 1) | edge
    P = P[keep]; extra = []
    for k, th in enumerate(THORNS):
        az = (th[1]-SEAM) % w+SEAM; ks = 14*dense
        for i, rho in enumerate(RHO):
            a = np.arange(ks)/ks*w+(i % 2)*np.pi/ks; extra.append(np.c_[az+rho*th[4]/STEM_R(th[0])*np.sin(a), th[0]+rho*th[3]*np.cos(a), np.full(ks, k+1), np.full(ks, rho)])
        extra.append([[az, th[0], k+1, 0.]])
    P = np.vstack([P]+extra); base = P[:, 2] == 0; pick = lambda m, c: np.where(m & base)[0][np.argsort(P[m & base, c])]
    lft, rgt = pick(np.abs(P[:, 0]-SEAM) < 1e-9, 1), pick(np.abs(P[:, 0]-SEAM-w) < 1e-9, 1); bot, top = pick(np.abs(P[:, 1]-cut(P[:, 0])) < 1e-9, 0), pick(P[:, 1] == 0, 0)
    loop = np.r_[top[:-1], rgt[:-1], bot[::-1][:-1], lft[::-1][:-1]]; F = cdt(np.c_[P[:, 0]*.0025, P[:, 1]/K]*1000, [loop], eps=1e-6)
    q, phi, rho = P[:, 1].copy(), P[:, 0], P[:, 3]; V = st.surf(q, phi)
    for k, (s0, az, H, A, B, hook) in enumerate(THORNS):
        m = P[:, 2] == k+1; f = rho[m]; az = (az-SEAM) % w+SEAM; a = f**.35; d0, t0 = st.dirs(s0, az)
        qs = s0+(q[m]-s0)*a-(1-f)**1.2*A*.10; ps = az+(phi[m]-az)*a; t = (1-f)**1.5*(1+.5*f)
        V[m] = st.surf(qs, ps)+H*t[:, None]*d0+hook*H*(t**1.9)[:, None]*t0+np.random.default_rng(k).normal(0, .00004, (m.sum(), 3))*(f > 0)[:, None]
    weld = np.arange(len(P)); weld[rgt] = lft
    if (np.cross(V[F[:, 1]]-V[F[:, 0]], V[F[:, 2]]-V[F[:, 0]])*(V[F].mean(1)-st.c(q[F].mean(1)))).sum(1).mean() < 0: F = F[:, ::-1]          # winding outward
    M.add(V, F, uv_strip('STEM', (phi-SEAM)/w, q/T.STEM_LEN), mesh_normals(V, F, weld))
    b = bot[:-1]; c = V[b].mean(0); R = [V[b], c+(V[b]-c)*.6, c[None]]; m = len(b); i = np.arange(m); j = (i+1) % m                               # cut face
    F2 = np.r_[np.c_[i, j, j+m], np.c_[i, j+m, i+m], np.c_[i+m, j+m, np.full(m, 2*m)]]; a = phi[b]; u = np.r_[np.c_[np.cos(a), np.sin(a)]*.97, np.c_[np.cos(a), np.sin(a)]*.58, [[0, 0]]]
    v2 = np.vstack(R); n2 = nrm(np.cross(v2[j[0]]-c, v2[m//2]-c)); n2 = nrm(np.linalg.svd(V[b]-c)[2][2]); n2 = n2 if n2@st.d(S_END) > 0 else -n2
    if np.cross(v2[F2[0, 1]]-v2[F2[0, 0]], v2[F2[0, 2]]-v2[F2[0, 0]])@n2 < 0: F2 = F2[:, ::-1]
    M.add(v2, F2, uv_strip('CUT', u[:, 0]*.5+.5, u[:, 1]*.5+.5), np.tile(n2, (len(v2), 1)))
    return M

def add_hairs(M, st, n=84, seed=3):
    """stalked glands on the pedicel and the lower hip"""
    r = np.random.default_rng(seed)
    for i in range(n):
        ph = r.uniform(0, 2*np.pi); L = r.uniform(.00045, .00095); w = .000045
        if i % 6 == 0:
            z = r.uniform(-.0118, -.0075); R = float(hip_radius(z, ph)); p = np.array([R*np.cos(ph), R*np.sin(ph), z]); d = nrm(np.array([np.cos(ph), np.sin(ph), -.35]))
        else: s = .034*r.random()**1.35; p = st.surf(np.array([s]), np.array([ph]))[0]; d, t = st.dirs(s, ph); d = nrm(d+t*r.normal(-.15, .25))
        a = nrm(np.cross(d, [.3, .5, .81])); b = np.cross(d, a); k = np.arange(3)*2*np.pi/3; ring = np.cos(k)[:, None]*a+np.sin(k)[:, None]*b; hr = r.uniform(.00009, .00014); p = p-d*.0001
        v = np.vstack([p+ring*w*1.7, p+d*L+ring*w, p+d*(L-.00002), p+d*(L+hr*.9)+ring*hr, p+d*(L+hr*2.1)]); j = (np.arange(3)+1) % 3; i3 = np.arange(3)
        f = np.r_[np.c_[i3, j, j+3], np.c_[i3, j+3, i3+3], np.c_[np.full(3, 6), i3+7, j+7][:, ::-1], np.c_[i3+7, j+7, np.full(3, 10)]]
        M.add(v, f, uv_strip('HAIR', np.r_[np.full(3, .05), np.full(3, .5), .72, np.full(4, .9)], np.full(11, .5)), np.vstack([ring, ring, -d, ring, d]))

# ================================================================== leaflets
class Flat:
    """flat real-time mesh of one leaflet variant: teeth in the outline, edges along the veins (valleys) and between them (ridges)"""
    def __init__(s, tile, rmin=1.75, fine=False):
        z = np.load(f'{CACHE}/leaf_{tile}.npz'); s.tile = tile; s.L = LEAF[tile]['L']; O = z['outline'] if fine else z['low']
        d = np.linalg.norm(O-np.roll(O, 1, 0), axis=1) > (.05 if fine else .14); O = O[d]
        s.hs, (W, H, p, m) = float(z['hstep']), z['hsize']; s.map = (W, H, p, m); s.h = gaussian_filter(z['hgeo'].astype(np.float32), .35/s.hs); s.sec = z['sec']; s.O = O
        s.up = s.lo = s.tri(O, rmin, True)                       # one triangulation for both faces: they can never cross
        s.hw = lambda y: np.maximum(np.interp(y/s.L, LEAF[tile]['y'], LEAF[tile]['w'])*LEAF[tile]['W'], 1.2)
    def hgeo(s, x, y):
        W, H, p, m = s.map; return map_coordinates(s.h, [(H-m-y*p)/4-.5, (W/2+x*p)/4-.5], order=1, mode='nearest')
    def tri(s, O, rmin, veins):
        lo, hi, f = T.inside_fn(O); P = [O]; lines = []; n = len(O); rng = np.random.default_rng(1)
        def put(c): nonlocal n; P.append(c); n += len(c); return np.arange(n-len(c), n)
        ym = np.linspace(.6, s.L-1.6, 22 if veins else 15); lines.append(put(np.c_[T.midrib_x(s.tile, ym), ym])); t = ym[:-5]; mx = T.midrib_x(s.tile, t)
        for sg in (1, -1): c = np.c_[mx+sg*(1.25 if veins else .95), t]; put(c[f(c, .7)])
        def away(c, r): k = cKDTree(np.vstack(P)); return c[(k.query(c)[0] > r) & f(c, .75)]
        if veins:
            for q in s.sec: put(away(q[1:], .9))
        c = np.vstack([np.c_[np.arange(-24, 24, rmin*1.1)+(j % 2)*rmin*.55, np.full(len(np.arange(-24, 24, rmin*1.1)), y)] for j, y in enumerate(np.arange(1, s.L, rmin*.95))])
        c = c+rng.normal(0, rmin*.12, c.shape); c = c[f(c, .8)]; put(away(c, rmin*.72)); P = np.vstack(P); return P, cdt(P, [np.arange(len(O))], lines)

FL = {}
def flat(tile, fine=False):
    if (tile, fine) not in FL: FL[tile, fine] = Flat(tile, .62 if fine else 1.60, fine)
    return FL[tile, fine]

class Leaflet:
    """bends a flat leaflet: fold along the midrib, arched halves, wavy margin, twist, drooping tip.  local frame: +Y midrib, +Z upper side, mm"""
    def __init__(s, F, seed, soft=1.):
        r = np.random.default_rng(seed); s.F, L = F, F.L; u = r.uniform; s.b0 = np.tan(np.radians(u(12, 28))); s.b1 = u(.35, .8); s.kc = u(.35, 1.05); s.tw = np.radians(u(-16, 16)); s.sx, s.sy = u(.92, 1.06), u(.95, 1.05)
        s.w = [(u(1.0, 2.1)*soft, u(1.3, 2.4), u(0, 1), u(.3, .8)*soft, u(3.2, 4.6), u(0, 1)) for _ in (0, 1)]; s.lf = [(u(.25, .6), *r.normal(0, .075, 2), u(0, 6)) for _ in range(3)]
        t = np.linspace(-.05, 1.05, 400); th = np.radians(u(-14, -2))+np.radians(u(18, 42))*soft*t+np.radians(u(14, 46))*smooth(.62, 1.02, t)+np.radians(u(-7, 7))*np.sin(t*5+u(0, 6)); ph = np.radians(u(-9, 9))*t+np.radians(u(-10, 10))*t*t+np.radians(u(-14, 14))*smooth(.75, 1.05, t)
        d = np.c_[np.sin(ph)*np.cos(th), np.cos(ph)*np.cos(th), -np.sin(th)]; C = np.cumsum(d*L*s.sy*(t[1]-t[0]), 0); C -= [np.interp(0, t, C[:, i]) for i in range(3)]; s.t, s.C, s.th, s.ph = t, C, th, ph
        s.asym = u(-.25, .25)
    def pos(s, x, y, h):
        F = s.F; t = y/F.L; x0 = x-T.midrib_x(F.tile, y); hw = F.hw(np.clip(y, 0, F.L)); q = np.clip(np.abs(x0)/hw, 0, 1.25); sg = np.sign(x0); e = 1.3; ax = np.sqrt(x0*x0+e*e)-e
        b = s.b0*(1-s.b1*np.clip(t, 0, 1))*(1+s.asym*sg); z = b*ax-s.kc*b*ax*ax/(hw+4)*.9
        for k, side in ((0, 1), (1, -1)):
            A, f, p, A2, f2, p2 = s.w[k]; env = np.sin(np.pi*np.clip(t*.9+.06, 0, 1))**.7
            z = z+(sg == side)*env*(q**2.3*A*np.sin(2*np.pi*(f*t+p))+q**3.5*A2*np.sin(2*np.pi*(f2*t+p2)))
        for A, kx, ky, p in s.lf: z = z+A*np.sin(kx*x0*2+ky*y*2+p)
        z = z+h; xs = x0*np.cos(np.arctan(b*.8))*s.sx; a = s.tw*(np.clip(t, 0, 1.05)-.15); X, Z = xs*np.cos(a)-z*np.sin(a), xs*np.sin(a)+z*np.cos(a)
        I = lambda v: np.interp(t, s.t, v); th, ph = I(s.th), I(s.ph); C = np.stack([I(s.C[:, i]) for i in range(3)], -1)
        Bv = np.stack([np.cos(ph), -np.sin(ph), 0*ph], -1); N = np.stack([np.sin(ph)*np.sin(th), np.cos(ph)*np.sin(th), np.cos(th)], -1); return C+Bv*X[..., None]+N*Z[..., None]

def add_leaflet(M, F, D, origin, ax, up, scale, mirror=1, detail=None):
    """D: Leaflet deformation, ax: direction of the midrib, up: upper side"""
    y = nrm(ax); z = nrm(up-(up@y)*y); x = np.cross(y, z); R = np.stack([x*mirror, y, z], 0)*scale*1e-3; dk = cKDTree(F.O)
    def surf(px, py, side):
        ed = dk.query(np.c_[px, py])[0]; h = F.hgeo(px, py)+(detail(px, py) if detail is not None else 0); t = .05+.075*np.clip(ed/1.2, 0, 1); x0 = px-T.midrib_x(F.tile, py); yy = np.clip(py/F.L, 0, 1)
        rib = .50*np.exp(-(x0/.42)**2)*(1-.85*yy)+.10*np.exp(-x0**2)*(1-yy); return D.pos(px, py, h+t if side > 0 else h-t-rib*np.clip(ed/.8, 0, 1))
    def norm(P, side):
        e = .28 if detail is None else .10; a = surf(P[:, 0]+e, P[:, 1], side)-surf(P[:, 0]-e, P[:, 1], side); b = surf(P[:, 0], P[:, 1]+e, side)-surf(P[:, 0], P[:, 1]-e, side); return nrm(np.cross(a, b))
    out = []
    for side, (P, tr) in ((1, F.up), (-1, F.lo)):
        v = surf(P[:, 0], P[:, 1], side)@R+origin; n = norm(P, side)@R*side; f = tr if side*mirror > 0 else tr[:, ::-1]; M.add(v, f, uv(F.tile, P[:, 0], P[:, 1]), n, 0 if side > 0 else 1); out.append(v)
    m = len(F.O); a, b = out[0][:m], out[1][:m]; tg = nrm(np.roll(a, -1, 0)-np.roll(a, 1, 0)); nn = np.cross(tg, nrm(a-b))*mirror; i = np.arange(m); j = (i+1) % m
    f = np.r_[np.c_[i, i+m, j+m], np.c_[i, j+m, j]]; M.add(np.r_[a, b], f if mirror > 0 else f[:, ::-1], np.tile(uv(F.tile, F.O[:, 0], F.O[:, 1]), (2, 1)), np.r_[nn, nn], 0)
    return out[0], F.up[1]

# ================================================================== compound leaf
LEAVES = [dict(seed=101, elev=46, drop=58, side=-16, sun=.40, face=.40, scale=.88, L=(.022, .021, .011), sizes=(.98, .86, .82, .66, .70), tint=(1.09, 1.04, .88)),
          dict(seed=202, elev=40, drop=58, side=20, sun=.35, face=.62, scale=1.04, L=(.028, .026, .013), sizes=(1.0, .84, .90, .70, .64), tint=(1.0, 1.0, 1.0)),
          dict(seed=303, elev=38, drop=54, side=26, sun=.35, face=.55, scale=1.0, L=(.026, .025, .012), sizes=(1.0, .88, .83, .67, .72), tint=(.96, .99, 1.01))]     # face: how much a leaf turns to the shop front
TILE_PLAN = [('B', 1, 'C', -1, 'B', -1, 'B', 1, 'A', -1), ('A', 1, 'B', -1, 'C', 1, 'A', -1, 'C', -1), ('C', -1, 'A', 1, 'B', 1, 'C', 1, 'A', -1)]     # tile, mirror of: terminal, right2, left2, right1, left1

def tube(M, C, rad, U, seg, vv, groove=.32):
    """tube along C (k,3), radius (k), adaxial direction U (k,3); rachis strip, groove on the adaxial side"""
    t = nrm(np.gradient(C, axis=0)); U = nrm(U-(U*t).sum(1, keepdims=True)*t); S = np.cross(t, U); a = np.linspace(-np.pi, np.pi, seg+1); prof = 1-groove*np.exp(-(a/.48)**2)+.10*np.exp(-((np.abs(a)-.72)/.3)**2)
    V = C[:, None]+(U[:, None]*np.cos(a)[None, :, None]+S[:, None]*np.sin(a)[None, :, None])*(rad[:, None]*prof[None])[..., None]; k = len(C); f = grid_tris(k, seg+1)
    v = V.reshape(-1, 3); w = np.arange(k*(seg+1)); w[seg::seg+1] = w[0::seg+1]; n = mesh_normals(v, f, w); c = np.repeat(C, seg+1, 0)
    if ((v-c)*n).sum() < 0: f = f[:, ::-1]; n = -n
    M.add(v, f, uv_strip('RACHIS', np.tile((a+np.pi)/(2*np.pi), k), np.repeat(vv, seg+1)), n)

TRY, STEM_BVH = {}, []
def build_leaf(i, st, fine=False):
    M = Mesh(); P = LEAVES[i]; nd = NODES[i]; r = np.random.default_rng(P['seed']); info = []; M.tint = tint = np.array(P['tint'])
    out = st.dirs(nd['s'], nd['az'])[0]; out = nrm(out-(out@UP)*UP); lat = np.cross(UP, out); sc = P['scale']; l1, l2, l3 = [q*sc for q in P['L']]; Lr = l1+l2+l3
    s = np.linspace(0, Lr, 34 if not fine else 80); f = s/Lr; el = np.radians(P['elev']+22*np.exp(-f/.07)-P['drop']*f**1.25+3*np.sin(f*9+i)); tz = np.radians(P['side'])*f**1.2+np.radians(4)*np.sin(f*7+2*i)
    d = np.cos(el)[:, None]*(np.cos(tz)[:, None]*out+np.sin(tz)[:, None]*lat)+np.sin(el)[:, None]*UP; base = st.c(nd['s'])+out*float(st.radius(np.array(nd['s']), np.array(nd['az'])))*.55
    C = base+np.r_[[[0, 0, 0]], np.cumsum(.5*(d[1:]+d[:-1])*np.diff(s)[:, None], 0)]
    tgt = nrm(UP*.62+LIGHT*P['sun']+FRONT*P['face']); ad = nrm(UP-(d@UP)[:, None]*d); k = smooth(.12, .75, f)[:, None]; U = nrm(ad*(1-k)+nrm(tgt-(d@tgt)[:, None]*d)*k)
    s1, s2 = l1, l1+l2; rad = sc**.5*np.interp(f, [0, .02, .06, .14, .5, 1], [.00215, .00190, .00135, .00108, .00090, .00066])*(1+.32*np.exp(-((s-s1)/.0014)**2)+.28*np.exp(-((s-s2)/.0013)**2)+.25*np.exp(-((s-Lr)/.0012)**2)+.03*np.sin(s*900))
    tube(M, C, rad, U, 9 if not fine else 24, s/T.RACHIS_LEN+.02)
    I3 = lambda q, A: np.array([np.interp(q, s, A[:, j]) for j in range(3)]); at = lambda q: (I3(q, C), nrm(I3(q, d)), nrm(I3(q, U)))
    pl = TILE_PLAN[i]; job = [(Lr, 0, 0, P['sizes'][0]), (s2+.0006, -1, r.uniform(52, 62), P['sizes'][1]), (s2-.0006, 1, r.uniform(52, 64), P['sizes'][2]), (s1+.0007, -1, r.uniform(60, 74), P['sizes'][3]), (s1-.0007, 1, r.uniform(60, 74), P['sizes'][4])]
    from mathutils.bvhtree import BVHTree
    near = [STEM_BVH[0]] if STEM_BVH else []
    for j, (q, side, psi, size) in enumerate(job):
        c, t, u = at(q); b = np.cross(t, u); psi = np.radians(psi); a = nrm(t*np.cos(psi)-b*side*np.sin(psi))
        F = flat(pl[2*j], fine); D = Leaflet(F, P['seed']*10+j); a0, best = a, None
        for k in ([TRY[i, j]] if (i, j) in TRY else range(80)):                                             # small changes of the pose until the leaflet touches none of the others
            q_ = np.random.default_rng([P['seed'], j, k]); w = 1+k/40; a = nrm(a0-UP*q_.uniform(.02, .30)*w+u*q_.uniform(-.05, .14)*w+(t*q_.uniform(-.1, .12)*w if side else 0)); un = nrm(u*.75+tgt*.45+q_.normal(0, .13, 3)*w); un = nrm(un-(un@a)*a); o = c+a*(.0024*sc if side else .0002)
            if (i, j) in TRY: break
            tmp = Mesh(); g = add_leaflet(tmp, F, D, o, a, un, size*sc, pl[2*j+1]); bv = BVHTree.FromPolygons((g[0]*1e3).tolist(), g[1].tolist()); n = sum(len(bv.overlap(b)) for b in near)
            if best is None or n < best[0]: best = (n, k, a, un, o, bv)
            if n == 0: break
        if best: TRY[i, j] = best[1]; _, _, a, un, o, bv = best; near.append(bv)
        M.tint = tint
        if side:
            q0 = np.linspace(0, 1, 5)[:, None]; tube(M, c*(1-q0)+(o+a*.0009)*q0, np.array([.00080, .00072, .00074, .00066, .00030])*sc**.5, np.tile(un, (5, 1)), 6 if not fine else 16, np.linspace(.45, .50, 5), .2)
        M.tint = tint*(1+r.normal(0, .055))*(1+np.array([1, .35, -1])*r.normal(0, .06))                     # every leaflet: a little lighter / more olive / bluer
        info.append(add_leaflet(M, F, D, o, a, un, size*sc, pl[2*j+1], detail(pl[2*j]) if fine else None))
    M.tint = tint
    for side in (1, -1):                                      # stipules: two narrow wings on the first 17 mm, ending in free pointed ears
        nv, nu = (13, 4) if not fine else (40, 12); vv = np.linspace(0, 1, nv); w = np.interp(vv, [0, .06, .2, .5, .68, .76, .88, 1], [.35, .75, .95, 1.0, 1.15, .85, .42, .02])*.0021*sc; free = np.clip((vv-.70)/.30, 0, 1); uu = np.linspace(0, 1, nu); L = .0165*sc; X = []
        for v, wd, fr in zip(vv, w, free):
            c, t, u = at(v*L); b = np.cross(t, u)*-side; rr = np.interp(v*L, s, rad); root = c+u*rr*.45+b*rr*.80+b*fr**1.4*.0034*sc+u*fr*.0006; dr = nrm(b*(1-.25*fr)+u*(.42+.30*np.sin(v*5+i+side)))
            X.append(root[None]+dr*(uu[:, None]*wd)+u*(uu[:, None]**2*.0005*np.sin(v*9+side)))
        V = np.array(X).reshape(-1, 3); fc = grid_tris(nv, nu); n = mesh_normals(V, fc)
        if (n@at(.008)[2]).mean() < 0: fc = fc[:, ::-1]; n = -n
        uvv = uv_strip('STIP', np.tile(uu, nv)*np.repeat(np.minimum(w/w.max()*1.15, 1), nu), np.repeat(vv, nu)); M.add(V+n*.00007, fc, uvv, n); M.add(V-n*.00007, fc[:, ::-1], uvv, -n)
    return M, info

def detail(tile):
    """fine relief (high-poly only): h - hgeo in mm"""
    z = np.load(f'{CACHE}/leaf_{tile}.npz'); W, H, p, m = z['hsize']; g = z['hdet'].astype(np.float32); return lambda x, y: map_coordinates(g, [(H-m-y*p)/4-.5, (W/2+x*p)/4-.5], order=1, mode='nearest')

# ================================================================== Blender side
def to_object(name, d, coll, mats):
    import bpy
    me = bpy.data.meshes.new(name); me.vertices.add(len(d['v'])); me.vertices.foreach_set('co', d['v'].astype(np.float32).ravel()); t = d['t'].astype(np.int32); me.loops.add(t.size); me.loops.foreach_set('vertex_index', t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, t.size, 3, dtype=np.int32))
    me.polygons.foreach_set('material_index', d['m'].astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', d['uv'][t.ravel()].astype(np.float32).ravel()); me.update(calc_edges=True)
    if 'side' in d: me.attributes.new('_side', 'FLOAT', 'POINT').data.foreach_set('value', d['side'].astype(np.float32)); me.attributes.new('_tint', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', d['tint'].astype(np.float32).ravel())
    for m in mats: me.materials.append(m)
    me.normals_split_custom_set_from_vertices(d['n'].astype(np.float32)); o = bpy.data.objects.new(name, me); coll.objects.link(o); return o

def materials():
    """rose_leaf_front / rose_leaf_back; thin-sheet translucency for the closed 0.25 mm solids: light passes the inner faces"""
    import bpy
    out = []
    for name in ('rose_leaf_front', 'rose_leaf_back'):
        m = bpy.data.materials.get(name)
        if m: out.append(m); continue
        back = name.endswith('back'); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new('ShaderNode'+t); L = nt.links.new
        def tex(f, data): n = N('TexImage'); n.image = bpy.data.images.load(f'{T.TEX}/rose_leaf_{f}.png', check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return n
        def rng(x, a, b, c, d): k = N('MapRange'); [setattr(k.inputs[i+1], 'default_value', v) for i, v in enumerate((a, b, c, d))]; L(x, k.inputs[0]); return k.outputs[0]
        b = N('BsdfPrincipled'); col = tex(name.split('_')[-1], False); nm = N('NormalMap'); nm.uv_map = 'UVMap'; ni = tex('normal', True); orm = tex('orm', True); sep = N('SeparateColor'); L(orm.outputs[0], sep.inputs[0])
        ta = N('Attribute'); ta.attribute_name = '_tint'; mt = N('VectorMath'); mt.operation = 'MULTIPLY'; L(col.outputs[0], mt.inputs[0]); L(ta.outputs['Vector'], mt.inputs[1]); base = mt.outputs[0]; L(base, b.inputs['Base Color'])
        if back:                                                                   # same relief seen from below: x and y change sign, a bit stronger
            s2 = N('SeparateColor'); L(ni.outputs[0], s2.inputs[0]); c2 = N('CombineColor'); L(rng(s2.outputs[0], 0, 1, 1.15, -.15), c2.inputs[0]); L(rng(s2.outputs[1], 0, 1, 1.15, -.15), c2.inputs[1]); L(s2.outputs[2], c2.inputs[2]); L(c2.outputs[0], nm.inputs['Color']); L(rng(sep.outputs[1], 0, 1, .5, 1), b.inputs['Roughness'])
        else: L(ni.outputs[0], nm.inputs['Color']); L(sep.outputs[1], b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .35
        L(nm.outputs[0], b.inputs['Normal']); b.inputs['Specular IOR Level'].default_value = .25 if back else .40
        tr = N('BsdfTranslucent'); hs = N('HueSaturation'); hs.inputs['Hue'].default_value = .484; hs.inputs['Saturation'].default_value = 1.25; hs.inputs['Value'].default_value = 1.65; L(base, hs.inputs['Color']); L(hs.outputs[0], tr.inputs['Color'])
        mx = N('MixShader'); L(rng(sep.outputs[2], 0, .85, .42, 0), mx.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2])
        ge = N('NewGeometry'); tp = N('BsdfTransparent'); m2 = N('MixShader'); th = N('Math'); th.operation = 'LESS_THAN'; th.inputs[1].default_value = .8; L(sep.outputs[2], th.inputs[0]); mu = N('Math'); mu.operation = 'MULTIPLY'; L(th.outputs[0], mu.inputs[0]); L(ge.outputs['Backfacing'], mu.inputs[1])
        L(mu.outputs[0], m2.inputs[0]); L(mx.outputs[0], m2.inputs[1]); L(tp.outputs[0], m2.inputs[2]); o = N('OutputMaterial'); L(m2.outputs[0], o.inputs[0]); out.append(m)
    return out

def build_all(fine=False):
    st = Stem(); parts = {}; h = build_hip(30 if not fine else 96); s = build_stem(st, 16, 1 if not fine else 3); add_hairs(s, st); parts['hip'] = h.done(); parts['stem'] = s.done(); info = []
    if not fine:
        from mathutils.bvhtree import BVHTree
        TRY.clear(); STEM_BVH[:] = [BVHTree.FromPolygons((parts['stem']['v']*1e3).tolist(), parts['stem']['t'].tolist())]
    for i in range(3): m, inf = build_leaf(i, st, fine); parts[f'leaf_{i+1}'] = m.done(); info.append(inf)
    return parts, info, st

def check(parts, info):
    """leaflets against each other, stem, sepals and petals (all bloom states): number of crossing triangle pairs"""
    import bpy; from mathutils.bvhtree import BVHTree as B; import rose_sepals as R
    mk = lambda v, t: B.FromPolygons((v*1e3).tolist(), t.tolist()); L = [(f'leaf_{i+1}.{j}', mk(*x)) for i, inf in enumerate(info) for j, x in enumerate(inf)]; out = {}
    st = mk(parts['stem']['v'], parts['stem']['t']); hp = mk(parts['hip']['v'], parts['hip']['t'])
    for a, (n, x) in enumerate(L):
        for m, y in L[:a]+[('stem', st), ('hip', hp)]:
            k = len(x.overlap(y))
            if k: out[f'{n} x {m}'] = k
    if os.path.exists(R.bloom_path()):
        P = R.Petals(R.bloom_path()); F = np.concatenate([P.f+p*23*31 for p in range(len(P.var))]); z = np.load(BUILD+'/rose_sepals.npz') if os.path.exists(BUILD+'/rose_sepals.npz') else None
        for q in np.linspace(0, 1, 11):
            o = [('petals', mk(P.verts(q)*1e-3, F))]
            if z is not None: o += [(f'sepal_{i}', mk(d['v'], d['t'])) for i, d in enumerate(R.shells(np.tensordot(R.catw(q, len(z['net'])), z['net'].astype(float), 1), z['variant'], hairs=0))]
            for m, y in o:
                for n, x in L:
                    k = len(x.overlap(y))
                    if k: out[f'{n} x {m} q={q:.1f}'] = k
    return out

def bake_ao(objs, dist=.045, spp=160):
    import bpy
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.cycles.samples = spp
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    for o in objs:
        me = o.data; a = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT'); me.color_attributes.active_color = a; me.color_attributes.render_color_index = 0
        for x in list(bpy.context.selected_objects): x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); a = me.color_attributes['Color']; n = len(a.data); c = np.empty(n*4, np.float32); a.data.foreach_get('color', c); c = c.reshape(-1, 4); ao = np.clip(c[:, 0], .22, 1)            # vertices buried in a joint must not bleed black
        e = np.empty(len(me.edges)*2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); s = ao.copy(); k = np.ones(n)                     # one light smoothing step against bake noise
        for p, q in ((0, 1), (1, 0)): np.add.at(s, e[:, p], ao[e[:, q]]); np.add.at(k, e[:, p], 1)
        c[:, 0] = .5*ao+.5*s/k; c[:, 1:] = 1; a.data.foreach_set('color', c.ravel()); print(f'   AO {o.name}: mean {c[:, 0].mean():.2f} min {c[:, 0].min():.2f}', flush=True)

def main():
    import bpy
    arg = sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True); col = bpy.data.collections.new('realtime'); bpy.context.scene.collection.children.link(col); mats = materials(); parts, info, st = build_all()
    objs = [to_object(k, v, col, mats) for k, v in parts.items()]; tot = 0
    for k, v in parts.items(): tot += len(v['t']); print(f"{k:8s} {len(v['t']):6d} tris {len(v['v']):6d} verts")
    print('total', tot, 'tris; lowest point below the origin: bloom frame %.4f, hero pose %.4f' % (min(v['v'][:, 2].min() for v in parts.values()), min((v['v']@W2B)[:, 2].min() for v in parts.values())), flush=True)
    if '--nosepals' not in arg and '--keepsepals' not in arg: import rose_sepals; rose_sepals.write()
    if '--noao' not in arg: bake_ao(objs)
    for x in list(bpy.context.selected_objects): x.select_set(False)
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=BUILD+'/rose_green.glb', export_format='GLB', use_selection=True, export_yup=True, export_normals=True, export_texcoords=True, export_attributes=True, export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    print(os.path.getsize(BUILD+'/rose_green.glb')/1e6, 'MB')
    if '--noblend' not in arg:
        c2 = bpy.data.collections.new('highpoly'); bpy.context.scene.collection.children.link(c2); hp, _, _ = build_all(True)
        for k, v in hp.items(): to_object(k+'_high', v, c2, mats); print(k, 'high', len(v['t']), 'tris')
        if '--nosepals' not in arg: import rose_sepals; rose_sepals.to_blender(col, mats)
        bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=BUILD+'/rose_green.blend', compress=True)

if __name__ == '__main__': main()
