"""rose_leaf_tex - textures of everything green on the rose (leaflets, sepals, stem, thorns, rachis, stipules).

    nice -n 10 /home/user/of-work/venv/bin/python blender/rose_leaf_tex.py            # everything (about 12 min)
    ... rose_leaf_tex.py --only A          only one tile (A B C S0 S1 STRIPS), other tiles from cache
    ... rose_leaf_tex.py --nobake          veins, height, colour without the Cycles bake (quick look)

Outputs: /home/user/of-work/build/tex/rose_leaf_{front,back,normal,orm}.png (2048) and
         /home/user/of-work/build/cache/leaf_*.npz (outline, veins, height; read by rose_green.py)

Everything is grown procedurally and seeded: no photo is used.
  outline -> midrib + secondary veins -> closed space colonisation (3 orders: tertiary, quaternary, areoles)
  -> height field in mm -> dense displaced mesh -> Cycles selected-to-active bake (normal, AO, curvature).

ATLAS (image px, origin top left; 2048 x 2048)
  A       x    0.. 880  y    0..1272   leaflet variant 0, tip up,    21.0 px/mm
  B       x  880..1760  y    0..1272   leaflet variant 1, tip up,    21.0 px/mm
  C       x    0..1130  y 1272..2048   leaflet variant 2, tip RIGHT, 18.6 px/mm
  S0, S1  x 1130..1445, 1445..1760  y 1272..2048   sepal variants 0/1, tip up, 752 px per 36 mm tile
  STEM    x 1764..1932  y 0..2048      around (160 px = 2 pi from the back seam, + 4 px wrap each side), hip end at the top
  RACHIS  x 1938..2044  y 0..1100      around (98 px + 4 wrap), leaf base at the top, groove in the middle
  HIP     x 1938..2044  y 1106..1440   around = vertical (326 px + 4 wrap), pedicel left .. calyx rim right
  STIP    x 1938..2044  y 1446..1740   stipule wing, base at the top, free tip down, rachis side left
  CUT     x 1938..2044  y 1746..1852   cut face of the stem (disc)
  HAIR    x 1938..2044  y 1858..1900   glandular hairs: stalk left, gland right
front.png = adaxial (upper / inner) side, back.png = abaxial side, same uv.  Strips are the same in both.
normal.png is the relief seen from the UPPER side; on the lower face use the same uv with normal.xy * -1.3.
orm: R cavity * AO, G roughness of the upper side (lower side: 1-(1-G)*.5), B thickness 0 thin .. 1 thick.
"""
import os, sys, time, hashlib
import numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rose_sepal_shape import ROSE_SEPAL

BUILD = '/home/user/of-work/build'; TEX = BUILD+'/tex'; CACHE = BUILD+'/cache'
N = 2048; SS = 2                                    # SS: supersampling of the painted layers

# name: x0, y0, w, h, px/mm, orientation, margin between the tile border and the base of the shape
TILES = dict(A=(0, 0, 880, 1272, 21.0, 'up', 36), B=(880, 0, 880, 1272, 21.0, 'up', 36), C=(0, 1272, 1130, 776, 18.6, 'right', 36),
             S0=(1130, 1272, 315, 776, 752/36, 'up', 14), S1=(1445, 1272, 315, 776, 752/36, 'up', 14))
STRIPS = dict(STEM=(1764, 0, 168, 2048), RACHIS=(1938, 0, 106, 1100), HIP=(1938, 1106, 106, 334), STIP=(1938, 1446, 106, 294),
              CUT=(1938, 1746, 106, 106), HAIR=(1938, 1858, 106, 42))
STEM_LEN, RACHIS_LEN, STIP_LEN, STIP_W = .270, .110, .017, .0040      # metres mapped on the strips
LIGHT_AZ = np.arctan2(.46, -.78)                    # azimuth of the side of the plant that faces the window

def sepal_rect(k):
    """uv rectangle (x, y, w, h; v up) that maps the flat tile coords (X+.5, Y) of sepal variant k into the atlas"""
    x0, y0, w, h, p, o, m = TILES[f'S{k}']; q = p*36; return (x0+w/2-q/2)/N, 1-(y0+h-m)/N, q/N, q/N

def uv(tile, X, Y):
    """atlas uv (origin bottom left, Blender convention) of local mm coords (X across, Y from the base to the tip)"""
    x0, y0, w, h, p, o, m = TILES[tile]
    if o == 'up': px, py = x0+w/2+X*p, y0+h-m-Y*p
    else: px, py = x0+m+Y*p, y0+h/2+X*p
    return np.stack([px/N, 1-py/N], -1)
def uv_strip(name, u, v):
    """u 0..1 around / across, v 0..1 along.  HIP is stored lying: u runs down, v to the right"""
    x0, y0, w, h = STRIPS[name]
    if name == 'STEM' or name == 'RACHIS': px, py = x0+4+u*(w-8), y0+4+v*(h-8)
    elif name == 'HIP': px, py = x0+4+v*(w-8), y0+4+u*(h-8)
    elif name == 'STIP': px, py = x0+4+u*(w-8), y0+4+v*(h-8)
    else: px, py = x0+4+u*(w-8), y0+4+v*(h-8)
    return np.stack([px/N, 1-py/N], -1)

# thorns: s (m below the hip end of the stem strip), azimuth, height, half length of the base along the stem, half width, hook
THORNS = [(.0600, -.40, .0058, .0046, .00150, .62), (.0980, -2.60, .0066, .0050, .00160, .70), (.1125, .35, .0062, .0050, .00160, .74),
          (.1490, -1.30, .0070, .0054, .00170, .60), (.1700, -3.05, .0076, .0058, .00180, .66), (.1950, .42, .0066, .0052, .00165, .78),
          (.2170, -2.20, .0072, .0056, .00170, .62), (.2390, -.15, .0062, .0050, .00160, .58)]
SEAM = np.pi/2                                      # azimuth of the u=0 edge of the STEM strip: at the back, free of thorns
STEM_R = PchipInterpolator([0, .02, .07, .14, .21, .27], [.00228, .00226, .00240, .00252, .00265, .00274])   # radius along the stem
NODES = [dict(s=.040, az=.60), dict(s=.080, az=-2.95), dict(s=.128, az=-1.0)]                               # leaf insertions

# ------------------------------------------------------------------ helpers
def lin(c): c = np.asarray(c, float)/255; return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4).astype(np.float32)
def srgb(l): l = np.clip(l, 0, 1); return np.where(l <= .0031308, l*12.92, 1.055*l**(1/2.4)-.055)
def smooth(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def noise(shape, cell, seed, oct=3, wrap=None, gain=.5, aniso=(1, 1)):
    """value noise, about -1..1; cell = size of the largest feature in px; wrap = axis that must tile"""
    h, w = shape; r = np.random.default_rng(seed); out = np.zeros(shape, np.float32); amp = 1; tot = 0
    for o in range(oct):
        cy, cx = max(cell*aniso[0]/2**o, 1.01), max(cell*aniso[1]/2**o, 1.01)
        ny, nx = max(int(round(h/cy)), 2), max(int(round(w/cx)), 2)
        g = r.standard_normal((ny+6, nx+6)).astype(np.float32)
        if wrap == 1: g[:, nx:] = g[:, :6]
        if wrap == 0: g[ny:] = g[:6]
        yy = (np.arange(h, dtype=np.float32)+.5)/h*ny+2; xx = (np.arange(w, dtype=np.float32)+.5)/w*nx+2
        mx, my = np.meshgrid(xx, yy)
        if wrap == 1: mx = np.where(mx >= nx+2, mx-nx, mx)
        if wrap == 0: my = np.where(my >= ny+2, my-ny, my)
        out += amp*cv2.remap(g, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); tot += amp*amp; amp *= gain
    return out/np.sqrt(tot)*.8
def over(c, col, a): a = np.asarray(a, np.float32); return c+(np.asarray(col, np.float32)-c)*(a[..., None] if a.ndim else a)

# ------------------------------------------------------------------ leaflet outline (mm)
LEAF = dict(
 A=dict(seed=11, L=56.0, W=17.3, n=(29, 31), y=[0, .02, .06, .12, .20, .31, .44, .58, .71, .82, .91, .965, 1], w=[.05, .27, .54, .765, .92, 1, .985, .865, .66, .42, .195, .075, 0],
        asym=.04, bend=1.0, sec=(8, 9), nick=None, dry=(1, 17), rust=[(7.2, 31.5, .38), (8.1, 32.2, .18), (-10.4, 17, .20)], young=0.),
 B=dict(seed=23, L=54.5, W=18.0, n=(27, 30), y=[0, .02, .06, .12, .20, .31, .45, .59, .73, .84, .925, .97, 1], w=[.05, .32, .62, .82, .945, 1, .985, .895, .68, .42, .19, .07, 0],
        asym=-.04, bend=-1.1, sec=(8, 8), nick=(-1, 14, .8), dry=None, rust=[(11.2, 24.5, .18)], young=1.),
 C=dict(seed=37, L=57.0, W=16.8, n=(33, 30), y=[0, .02, .06, .12, .20, .30, .42, .55, .68, .81, .905, .965, 1], w=[.05, .24, .50, .74, .91, 1, .985, .865, .66, .39, .175, .06, 0],
        asym=.03, bend=1.0, sec=(9, 8), nick=(1, 21, .45), dry=None, rust=[(-7, 22, .30), (5.2, 34, .16)], young=0.))
TOOTH = np.array([[0, 0], [.16, .23], [.36, .45], [.58, .63], [.81, .79], [1.0, .92], [1.19, 1.02], [1.115, .74], [1.045, .40], [1.0, .13]])
KEEP = [0, 2, 4, 6]                                 # the points of a tooth that the real-time mesh keeps

def margin(tile, side, n=1200):
    """smooth margin line of one side, base -> tip (n,2) in mm (before the teeth)"""
    P = LEAF[tile]; y = np.linspace(0, 1, n)**1.0; y = .5-.5*np.cos(np.pi*y)
    w = PchipInterpolator(P['y'], P['w'])(y)*P['W']*(1+side*P['asym'])*(1+.018*np.sin(y*9+P['seed']+side)+.012*np.sin(y*17+side*2+P['seed']))
    return np.c_[side*w+midrib_x(tile, y*P['L']), y*P['L']]
def midrib_x(tile, Y):
    P = LEAF[tile]; t = Y/P['L']; return P['bend']*(np.sin(np.pi*t*.95)-.35*np.sin(2*np.pi*t))*np.clip(t*3, 0, 1)

def leaflet_outline(tile):
    """-> fine closed outline (n,2), low outline for the real-time mesh, tooth tips [(side,x,y)]"""
    P = LEAF[tile]; r = np.random.default_rng(P['seed']); fine, low, tips = [], [], []
    for side, nt in zip((1, -1), P['n']):
        M = margin(tile, side); s = np.r_[0, np.cumsum(np.hypot(*np.diff(M, axis=0).T))]; Lm = s[-1]
        s0 = .085*Lm; f = (np.arange(nt)+.5)/nt
        w = (.62+.62*np.sin(np.pi*np.clip(f*.93+.05, 0, 1))**.8)*(1+r.normal(0, .15, nt)).clip(.62, 1.4)      # tooth length: larger in the middle
        e = s0+np.r_[0, np.cumsum(w)]/w.sum()*(Lm-s0-1.6)
        h = np.diff(e)*(.44+r.normal(0, .07, nt))*np.clip(.55+f*2.2, 0, 1)*np.clip(1.28-.55*f, 0, 1)
        T = np.gradient(M, axis=0); T /= np.hypot(*T.T)[:, None]; Nn = np.c_[T[:, 1], -T[:, 0]]*side
        at = lambda q: (np.c_[np.interp(q, s, M[:, 0]), np.interp(q, s, M[:, 1])], np.c_[np.interp(q, s, Nn[:, 0]), np.interp(q, s, Nn[:, 1])])
        S = np.linspace(0, s0, 26)[:-1]; p, _ = at(S); F = [p]; Lw = [p[::3]]
        for i in range(nt):
            z = TOOTH.copy(); d = e[i+1]-e[i]; a = 1; lean = r.normal(0, .05); hi = h[i]
            z[:, 1] += np.sin(np.pi*np.clip(z[:, 0], 0, 1))*r.normal(.02, .05); z[4:8, 0] += lean
            if P['nick'] and P['nick'][:2] == (side, i): hi = -P['nick'][2]*1.3; z[:, 1] = np.sin(np.pi*np.clip(z[:, 0], 0, 1))**.7*(1+.3*np.sin(z[:, 0]*14))
            q = e[i]+z[:, 0]*d; p, nn = at(np.minimum(q, Lm-.05)); pts = p+nn*((z[:, 1]-.45*(hi > 0))*hi)[:, None]
            F.append(pts); Lw.append(pts[KEEP]); tips.append((side, *pts[6], i))
        last, _ = at(np.linspace(e[-1]+.25, Lm-.02, 6)); F.append(last); Lw.append(last[2:-1:2])
        fine.append(np.vstack(F)); low.append(np.vstack(Lw))
    apex = np.array([[midrib_x(tile, P['L']), P['L']+.25]])
    return np.vstack([fine[0], apex, fine[1][::-1]]), np.vstack([low[0], apex, low[1][::-1]]), tips

# ------------------------------------------------------------------ veins (mm)
def leaflet_main_veins(tile, tips):
    """midrib and secondary veins: list of (points, r0, r1, order)"""
    P = LEAF[tile]; r = np.random.default_rng(P['seed']+100); L = P['L']; V = []
    y = np.linspace(-1.5, L-.15, 240); V.append((np.c_[midrib_x(tile, np.maximum(y, 0)), y], .40, .06, 1))
    for side, ns in zip((1, -1), P['sec']):
        M = margin(tile, side); mt = cKDTree(M); prev = None
        t = np.linspace(0, 1, ns); ys = L*(.045+.83*(t**.93)); ys = ys+r.normal(0, .006, ns)*L+(L*.022 if side < 0 else 0)
        tip = np.array([(a[1], a[2]) for a in tips if a[0] == side])
        curves = []
        for i, y0 in enumerate(ys):
            f = y0/L; ang = np.radians(np.interp(f, [0, .1, .5, .9], [76, 66, 57, 42])+r.normal(0, 3))
            p = np.array([midrib_x(tile, y0), y0]); c = [p]; total = None; k = 0; ph = r.uniform(0, 6)
            w0 = mt.query(p)[0]
            while k < 400:
                dm = mt.query(p)[0]; prog = 1-dm/w0
                a = ang-np.radians(3+27*np.clip(prog, 0, 1)**1.25)+.075*np.sin(k*.11+ph)+.05*np.sin(k*.29+2*ph)
                p = p+.25*np.array([side*np.sin(a), np.cos(a)]); c.append(p); k += 1
                if dm < max(1.7, .13*w0) or p[1] > L*.975: break
            curves.append(np.array(c))
        for i, c in enumerate(curves):
            e = c[-1]; d = c[-1]-c[-4]; d /= np.hypot(*d); r0 = np.interp(c[0, 1]/L, [0, .5, 1], [.17, .18, .10]); V.append((c, r0, .070, 2))
            # branch into the nearest tooth ahead
            q = tip-e; ok = (q@d > .4) & (np.hypot(*q.T) < 5)
            if ok.any():
                j = np.argmin(np.where(ok, np.hypot(*q.T)-.9*(q@d), 9e9)); T = tip[j]; u = np.linspace(0, 1, 14)[:, None]
                V.append(((1-u)**2*e+2*u*(1-u)*(e+d*.5*np.hypot(*(T-e)))+u**2*T, .085, .035, 2.4))
            # loop to the next secondary
            if i+1 < len(curves):
                n = curves[i+1]; g = n[int(len(n)*r.uniform(.84, .95))]; b = c[int(len(c)*r.uniform(.90, .97))]; u = np.linspace(0, 1, 26)[:, None]
                m = (b+g)/2+np.array([side*1.0, .7]); dn = mt.query(m)[0]
                V.append(((1-u)**2*b+2*u*(1-u)*(b+(d+np.array([-side*.40, .8]))*np.hypot(*(g-b))*.36)+u**2*g, .065, .05, 2.4))
    return V

def poisson(region, r, rng, avoid=None, ra=0):
    """darts: region(p)->bool, min distance r"""
    lo, hi, inside = region; n = int(np.prod((hi-lo)/r)*7); p = rng.uniform(lo, hi, (n, 2)); p = p[inside(p)]
    if avoid is not None: p = p[avoid.query(p)[0] > ra]
    t = cKDTree(p); keep = np.ones(len(p), bool); nb = t.query_ball_point(p, r)
    for i in range(len(p)):
        if keep[i]:
            for j in nb[i]:
                if j > i: keep[j] = False
    return p[keep]

def colonise(nodes, src, step, kill, K=40, maxit=80, jitter=.0, seed=0):
    """closed space colonisation (Runions et al. 2005): returns new nodes and edges (index pairs, incl. old nodes)"""
    rng = np.random.default_rng(seed); X = nodes.copy(); E = []; S = src.copy(); act = np.ones(len(S), bool)
    for it in range(maxit):
        ia = np.where(act)[0]
        if not len(ia): break
        tree = cKDTree(X); D, I = tree.query(S[ia], k=K); C = X[I]                       # ns,K,2
        pair = np.linalg.norm(C[:, :, None]-C[:, None], axis=-1)                         # |u-v|
        blocked = (np.maximum(D[:, None, :], pair) < D[:, :, None]-1e-9).any(2)          # some u closer to both
        rn = ~blocked; near = D < kill
        done = (~rn | near).all(1)
        for a in np.where(done)[0]:                                                      # close the loop in the source
            k = len(X); js = np.unique(I[a][rn[a]]); X = np.vstack([X, S[ia[a]]]); E += [(j, k) for j in js]; act[ia[a]] = False
        g = rn & ~near & ~done[:, None]
        a, b = np.where(g)
        if not len(a): continue
        v = I[a, b]; d = S[ia[a]]-X[v]; d /= np.linalg.norm(d, axis=1)[:, None]
        acc = np.zeros((len(X), 2)); np.add.at(acc, v, d); q = np.unique(v); n = acc[q]; l = np.linalg.norm(n, axis=1); ok = l > .15
        q = q[ok]; n = n[ok]/l[ok][:, None]+rng.normal(0, jitter, (ok.sum(), 2)); new = X[q]+n*step
        ok = cKDTree(X).query(new)[0] > step*.55; q, new = q[ok], new[ok]
        if not len(q): act[ia[np.unique(a)]] = False; continue
        k = len(X); X = np.vstack([X, new]); E += list(zip(q, range(k, k+len(q))))
    return X, np.array(E, int)

def smooth_graph(X, E, fixed, it=3):
    X = X.copy(); n = len(X)
    for _ in range(it):
        s = np.zeros((n, 2)); c = np.zeros(n)
        for a, b in ((0, 1), (1, 0)): np.add.at(s, E[:, a], X[E[:, b]]); np.add.at(c, E[:, a], 1)
        m = (c >= 2); m[:fixed] = False; X[m] = .45*X[m]+.55*(s[m]/c[m][:, None])
    return X

def inside_fn(O):
    c = O.astype(np.float32).reshape(-1, 1, 2)
    lo, hi = O.min(0), O.max(0); r = 20; m = np.zeros((int((hi[1]-lo[1])*r)+3, int((hi[0]-lo[0])*r)+3), np.uint8)
    cv2.fillPoly(m, [np.round((O-lo)*r+1).astype(np.int32)], 1); dt = cv2.distanceTransform(m, cv2.DIST_L2, 5)/r
    def f(p, d=0): q = np.clip(((p-lo)*r+1).astype(int), 0, np.array(m.shape)[::-1]-1); return dt[q[:, 1], q[:, 0]] > d
    return lo, hi, f

def resample(c, d):
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; q = np.linspace(0, s[-1], max(int(s[-1]/d)+1, 3)); return np.c_[np.interp(q, s, c[:, 0]), np.interp(q, s, c[:, 1])]

def network(main, O, tips, spacing, seed):
    """main veins + 3 orders by colonisation -> list of (segments (n,2,2), order)"""
    lo, hi, f = inside_fn(O); rng = np.random.default_rng(seed)
    X = np.vstack([resample(v[0], .3) for v in main]); segs = []
    for k, (sp, st) in enumerate(spacing):
        reg = (lo, hi, lambda p: f(p, .28*sp if k else .5)); t = cKDTree(X)
        S = poisson(reg, sp, rng, t, sp*.55)
        if k == 0 and len(tips): S = np.vstack([S, np.array([(a[1], a[2]) for a in tips])])
        n0 = len(X); X, E = colonise(X, S, st, st*1.3, K=60 if k == 0 else 44, jitter=.10 if k else .13, seed=seed+k)
        X = smooth_graph(X, E, n0, 3); segs.append((X[E].astype(np.float32), 3+k)); print('   order', 3+k, 'sources', len(S), 'segments', len(E), flush=True)
    return segs

# ------------------------------------------------------------------ rasterising
class Raster:
    """local image of a tile at SS * final resolution; rows go DOWN from the tip (like tip-up tiles)"""
    def __init__(self, tile):
        x0, y0, w, h, p, o, m = TILES[tile]
        if o == 'right': w, h = h, w
        self.w, self.h, self.p, self.m = w*SS, h*SS, p*SS, m*SS
    def px(self, P): return np.stack([self.w/2+P[..., 0]*self.p-.5, self.h-self.m-P[..., 1]*self.p-.5], -1)
    def grid(self): x, y = np.meshgrid(np.arange(self.w)+.5, np.arange(self.h)+.5); return ((x-self.w/2)/self.p).astype(np.float32), ((self.h-self.m-y)/self.p).astype(np.float32)
    def curves(self, cs, mask=None):
        mask = np.zeros((self.h, self.w), np.uint8) if mask is None else mask
        for c in cs: cv2.polylines(mask, [np.round(self.px(np.asarray(c))*16).astype(np.int32)], False, 255, 1, cv2.LINE_8, 4)
        return mask
    def segs(self, s, mask):
        q = np.round(self.px(s)*16).astype(np.int32)
        for a, b in q: cv2.line(mask, tuple(map(int, a)), tuple(map(int, b)), 255, 1, cv2.LINE_8, 4)
        return mask
    def poly(self, O): m = np.zeros((self.h, self.w), np.uint8); cv2.fillPoly(m, [np.round(self.px(O)*16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m
    def dist(self, mask): return cv2.distanceTransform(255-mask, cv2.DIST_L2, 5)/self.p             # mm
    def variable(self, curves):
        """distance / radius for curves with varying radius: returns signed-ish profile d, r (nearest curve pixel)"""
        mask = np.zeros((self.h, self.w), np.uint8); rad = np.zeros((self.h, self.w), np.float32)
        for c, r0, r1, *_ in curves:
            c = resample(np.asarray(c), .5/self.p*1.0); rr = np.linspace(r0, r1, len(c)); q = np.round(self.px(c)).astype(int)
            ok = (q[:, 0] >= 0) & (q[:, 0] < self.w) & (q[:, 1] >= 0) & (q[:, 1] < self.h); q, rr = q[ok], rr[ok]
            rad[q[:, 1], q[:, 0]] = np.maximum(rad[q[:, 1], q[:, 0]], rr); mask[q[:, 1], q[:, 0]] = 255
        d, (iy, ix) = distance_transform_edt(mask == 0, return_indices=True); return (d/self.p).astype(np.float32), cv2.GaussianBlur(rad[iy, ix], (0, 0), 3)

def g2(d, r): return np.exp(-np.clip((d/r)**2, 0, 30))

def build_leaflet(tile):
    t0 = time.time(); R = Raster(tile); P = LEAF[tile]; sd = P['seed']; O, low, tips = leaflet_outline(tile)
    main = leaflet_main_veins(tile, tips); segs = network(main, O, tips, [(2.05, .16), (.86, .11), (.43, .085)], sd+7)
    X, Y = R.grid(); sh = X.shape; mm = R.p
    poly = R.poly(O); dout = cv2.distanceTransform(255-(poly > 127).astype(np.uint8)*255, cv2.DIST_L2, 5)/mm; din = cv2.distanceTransform((poly > 127).astype(np.uint8), cv2.DIST_L2, 5)/mm
    edge = din-dout                                                      # signed distance to the margin, + inside
    d1, r1 = R.variable([v for v in main if v[3] == 1]); d2, r2 = R.variable([v for v in main if v[3] == 2]); d24, r24 = R.variable([v for v in main if v[3] == 2.4])
    m3 = R.segs(segs[0][0], np.zeros(sh, np.uint8)); d3 = R.dist(m3); d4 = R.dist(R.segs(segs[1][0], np.zeros(sh, np.uint8))); d5 = R.dist(R.segs(segs[2][0], np.zeros(sh, np.uint8)))
    ext = np.exp(-np.maximum(dout, 0)/.6)                                 # fade the relief outside the outline
    D2 = np.minimum(d1, np.minimum(d2, d24*1.15+.12)); D3 = np.minimum(D2, d3); D4 = np.minimum(D3, d4); D5 = np.minimum(D4, d5)
    mod = np.clip(1+.38*noise(sh, 9*mm, sd+1, 2), .35, 1.7); near = smooth(0, 4.2, edge)
    G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s*mm)
    puck = G((1-np.exp(-D2/1.45)).astype(np.float32), .30)*mod*(.30+.70*near)
    puck3 = G((1-np.exp(-D3/.42)).astype(np.float32), .10)*np.clip(1+.5*noise(sh, 5*mm, sd+2, 2), .3, 1.9)*(.45+.55*near)
    c4 = G((1-np.exp(-D4/.20)).astype(np.float32), .045); c5 = G((1-np.exp(-D5/.11)).astype(np.float32), .028)
    hgeo = .40*puck-.16*g2(d1, .9)*np.clip(1-Y/P['L']*.8, .2, 1)
    h = hgeo+.105*puck3+.030*c4+.0115*c5
    h += -.17*g2(d1, r1*1.6+.10)+.10*g2(d1, r1*.62)-.075*g2(d2, r2*1.5+.08)+.030*g2(d2, r2*.55)-.030*g2(d24, .16)-.022*g2(d3, .11)
    h += .0045*noise(sh, .16*mm, sd+3, 2)+.012*noise(sh, 1.3*mm, sd+4, 2)      # epidermis
    h += -.05*smooth(.45, 0, edge)*(edge > 0)                              # rolled margin
    # ---- flaws
    rust = np.zeros(sh, np.float32); ring = rust.copy()
    for x, y, r in P['rust']:
        d = np.hypot(X-x, Y-y)*(1+.35*noise(sh, .7*mm, sd+int(y), 2)); rust = np.maximum(rust, smooth(r, r*.35, d)); ring = np.maximum(ring, smooth(r*2.6, r*.9, d))
    h -= .03*rust
    # ---- colour, upper side (linear)
    n1, n2, n3 = noise(sh, 16*mm, sd+5, 3), noise(sh, 3.2*mm, sd+6, 3), noise(sh, .5*mm, sd+8, 2)
    c = np.empty(sh+(3,), np.float32); c[:] = lin((66, 98, 70)); y = np.clip(Y/P['L'], 0, 1)
    c = over(c, lin((92, 116, 62)), np.clip(.28+.17*n1+.12*n2, 0, .8)); c = over(c, lin((54, 86, 66)), np.clip(.20-.17*n1+.16*n2, 0, .55)); c = over(c, lin((104, 128, 66)), P['young']*.45)
    c *= (1+.055*n3+.05*n2)[..., None]
    c = over(c, lin((62, 94, 64)), .34*np.clip(1-puck*1.5, 0, 1)*(edge > -1))
    c *= (1-.10*(1-c4)-.05*(1-c5)*0+.05*puck3)[..., None]
    halo = np.exp(-D2/1.1)*.15+np.exp(-d3/.32)*.05+np.exp(-d4/.14)*.03; c = over(c, lin((98, 126, 76)), halo)
    vein = lambda d, r, s: smooth(r+s, r*.45, d)
    c = over(c, lin((96, 122, 76)), .10*vein(d4, .022, .05)); c = over(c, lin((100, 126, 78)), .15*vein(d3, .035, .07)); c = over(c, lin((102, 128, 80)), .20*vein(d24, r24*.7, .09))
    c = over(c, lin((106, 131, 80)), .30*vein(d2, r2*.36, .10)*smooth(.04, .15, r2)); mid = vein(d1, r1*.44, .08)
    c = over(c, lin((136, 151, 96)), .72*mid*np.clip(1.08-.75*y, 0, 1)); c = over(c, lin((130, 108, 74)), .34*mid*smooth(.2, .0, y))
    c = over(c, lin((96, 122, 80)), .30*smooth(2.6, .1, edge))                                           # slightly paler towards the margin
    brk = smooth(.05, .75, noise(sh, 7*mm, sd+41, 2)+.45*noise(sh, 1.6*mm, sd+42, 2)); red = smooth(.21, .06, edge)*smooth(-.55, -.25, edge)*brk; c = over(c, lin((116, 82, 58)), .62*red); c = over(c, lin((104, 104, 62)), .16*smooth(1.6, .1, edge)*np.clip(.3+.8*n1, 0, 1)); young = P['young']; c = over(c, lin((116, 104, 62)), young*np.clip(.16+.30*n1+.30*smooth(6, .3, edge)+.16*smooth(.6, 1, y), 0, .42))
    bk = np.empty_like(c); bk[:] = lin((128, 149, 116)); bk = over(bk, lin((140, 156, 112)), np.clip(.3+.3*n1, 0, .8)); bk *= (1+.045*n3+.055*n2)[..., None]
    bk = over(bk, lin((108, 132, 100)), .38*np.clip(puck3, 0, 1)*.7+.12*(c5)); 
    for d, r, a, s in ((d5, .02, .10, .05), (d4, .035, .20, .06), (d3, .06, .32, .08), (d24, r24, .44, .09), (d2, r2, .66, .10)): bk = over(bk, lin((154, 170, 126)), a*vein(d, r, s))
    m2 = vein(d1, r1*1.1, .12); bk = over(bk, lin((164, 176, 126)), .88*m2); bk = over(bk, lin((158, 112, 92)), .45*m2*smooth(.5, 0, y)); bk = over(bk, lin((132, 96, 74)), .50*red)
    gl = np.zeros(sh, np.float32); dry = gl.copy()
    for side, x, yy, i in tips:
        d = np.hypot(X-x, Y-yy); gl = np.maximum(gl, smooth(.17, .05, d)) if (i*7+int(side)*3+sd) % 5 < 2 else gl
        if P['dry'] and (side, i) == tuple(P['dry']): dry = np.maximum(dry, smooth(1.7, 1.1, d*(1+.35*noise(sh, 1.4*mm, 5, 3))))
    for q in (c, bk):
        q[:] = over(q, lin((106, 66, 48)), .6*gl); q[:] = over(q, lin((132, 136, 74)), .26*ring); q[:] = over(q, lin((106, 76, 50)), .70*rust)
        q[:] = over(q, lin((168, 140, 98)), .92*dry); q[:] = over(q, lin((104, 72, 46)), .7*smooth(.0, .5, dry)*smooth(1, .5, dry))
    # ---- roughness, thickness
    dust = smooth(.75, 1.7, noise(sh, 6*mm, sd+31, 4, gain=.62))                                     # faint dried water marks
    c = over(c, lin((150, 162, 140)), .10*dust)
    ro = .395+.045*n1+.030*n2+.035*n3+.10*(1-c4)+.10*vein(d3, .06, .08)+.14*vein(d2, r2, .10)+.16*mid+.16*dust+.22*rust+.3*dry+.08*smooth(.5, 0, edge)
    th = .16+.05*n2+.05*puck3-.04; 
    for d, r, a, s in ((d5, .02, .10, .05), (d4, .05, .22, .06), (d3, .09, .40, .08), (d24, r24*1.2, .50, .09), (d2, r2*1.25, .70, .11), (d1, r1*1.35, 1., .12)): th = th+(a-th)*np.clip(vein(d, r, s), 0, 1)*(a > th)
    th = np.maximum(th, .8*dry); th = np.maximum(th, .75*rust)
    np.savez(f'{CACHE}/leaf_{tile}.npz', outline=O, low=low, tips=np.array([t[:4] for t in tips]), hgeo=hgeo.astype(np.float16)[::4, ::4], hstep=4/mm, hsize=np.array([R.w, R.h, R.p, R.m]), hdet=(h-hgeo).astype(np.float16)[::4, ::4], hdet_step=4/mm,
             sec=np.array([resample(v[0], .5)[[int(round(f*(len(resample(v[0], .5))-1))) for f in np.linspace(0, 1, 9)]] for v in main if v[3] == 2]), mid=main[0][0])
    print(f'   {tile} painted in {time.time()-t0:.0f} s', flush=True)
    return dict(h=h, hgeo=hgeo, front=c, back=bk, rough=ro, thick=th, X=X, Y=Y)

# ------------------------------------------------------------------ sepals
def build_sepal(tile):
    k = int(tile[1]); R = Raster(tile); sd = 70+k; O = ROSE_SEPAL.outline(k, 2400)*36.; X, Y = R.grid(); sh = X.shape; mm = R.p; rng = np.random.default_rng(sd)
    poly = R.poly(O); m = (poly > 127).astype(np.uint8); din = cv2.distanceTransform(m, cv2.DIST_L2, 5)/mm; dout = cv2.distanceTransform(1-m, cv2.DIST_L2, 5)/mm; edge = din-dout
    y = Y/36; hw = np.maximum(ROSE_SEPAL.half(k, np.clip(y, 0, .97), 1)*36, .25); V = []
    for j, f in enumerate((0, -.26, .26, -.52, .52, -.76, .76)):        # parallel nerves that converge in the tip
        q = np.linspace(-.02, .965, 160); wj = ROSE_SEPAL.half(k, np.clip(q, 0, .97), 1)*36; x = f*wj*(1-.10*q)+.12*np.sin(q*11+j)*(f != 0); V.append((np.c_[x, q*36], (.26, .13, .13, .10, .10, .08, .08)[j], .035, 1 if j == 0 else 2))
    from rose_sepal_shape import LOBES
    for i, L in enumerate(LOBES[k]):
        lo, hi = ROSE_SEPAL.lobe(k, i, 20); mid = (lo+hi)/2*36; root = np.array([[mid[0, 0]*.45, mid[0, 1]-3.2]]); V.append((resample(np.vstack([root, mid]), .3), .10, .03, 2))
    segs = network(V, O, [], [(1.35, .14), (.60, .09)], sd+9)
    d1, r1 = R.variable(V[:1]); d2, r2 = R.variable(V[1:]); d3 = R.dist(R.segs(segs[0][0], np.zeros(sh, np.uint8))); d4 = R.dist(R.segs(segs[1][0], np.zeros(sh, np.uint8)))
    n1, n2, n3 = noise(sh, 9*mm, sd+1, 3), noise(sh, 2.2*mm, sd+2, 3), noise(sh, .32*mm, sd+3, 2); fib = noise(sh, .5*mm, sd+4, 3, aniso=(7, .45))
    h = -.16*g2(d1, .42)-.05*g2(d2, .28)-.022*g2(d3, .13)-.010*g2(d4, .08)+.012*fib+.006*n3+.02*n2                # abaxial nerves are raised = sunken here
    # stalked glands on the outer face
    P = poisson(inside_fn(O), .95, rng); P = P[rng.random(len(P)) < np.interp(P[:, 1], [0, 8, 22, 36], [.9, .75, .5, .35])]; g = R.dist(R.segs(np.stack([P, P+.001], 1), np.zeros(sh, np.uint8))); gland = smooth(.115, .05, g); h -= .055*gland
    vein = lambda d, r, s: smooth(r+s, r*.45, d)
    # inner face: pale, felted; outer face: green, flushed red
    f = np.empty(sh+(3,), np.float32); f[:] = lin((160, 176, 136)); f = over(f, lin((180, 188, 158)), np.clip(.45+.25*n1+.30*fib, 0, 1)); f = over(f, lin((140, 163, 112)), .55*smooth(.35, .95, y)); f = over(f, lin((190, 197, 172)), .75*smooth(1.5, .2, edge))
    f = over(f, lin((134, 156, 106)), .25*vein(d1, r1, .2)+.16*vein(d2, r2, .15)); f *= (1+.05*n3)[..., None]
    b = np.empty(sh+(3,), np.float32); b[:] = lin((98, 126, 74)); b = over(b, lin((120, 144, 84)), np.clip(.35+.3*n1, 0, .8)); b *= (1+.05*n2+.05*n3)[..., None]
    b = over(b, lin((132, 156, 98)), .45*vein(d1, r1*1.2, .16)+.28*vein(d2, r2, .12)+.10*vein(d3, .05, .08))
    fl = np.clip(.10+.34*n1+.22*n2+.55*smooth(.25, 1.0, y)+.30*smooth(1.7, .3, edge)*smooth(.1, .3, y), 0, .85); b = over(b, lin((132, 74, 62)), fl*.75); b = over(b, lin((186, 190, 160)), .62*smooth(.62, .10, edge)*smooth(.02, .1, y))
    b = over(b, lin((126, 48, 48)), .85*gland)
    tip = smooth(.90, .97, y); b = over(b, lin((120, 58, 48)), .5*tip); f = over(f, lin((140, 90, 70)), .4*tip)
    ro = .60+.04*n2+.05*n3+.05*fib-.10*0; th = np.clip(.45+.1*n2+.35*vein(d1, r1*1.3, .3)+.2*vein(d2, r2, .15)-.25*smooth(1.6, .2, edge), 0, 1)
    print(f'   {tile} painted', flush=True)
    return dict(h=h, hgeo=np.zeros(sh, np.float32), front=f, back=b, rough=ro, thick=th, X=X, Y=Y)

# ------------------------------------------------------------------ strips (stem, rachis, hip, stipule, cut, hair)
def _pad(a, name):                                                       # wrap 4 px on both sides of the round direction
    return a
def strip(name):
    x0, y0, w, h = STRIPS[name]; w, h = w*SS, h*SS; p = 4*SS; u = (np.arange(w)+.5-p)/(w-2*p); v = (np.arange(h)+.5-p)/(h-2*p); return np.meshgrid(u.astype(np.float32), v.astype(np.float32))
def build_strips():
    out = {}
    def wrapnoise(name, cell, seed, oct=3, aniso=(1, 1), ax=1):
        x0, y0, w, h = STRIPS[name]; w, h = w*SS, h*SS; p = 4*SS
        if ax == 1: a = noise((h, w-2*p), cell, seed, oct, wrap=1, aniso=aniso); return np.pad(a, ((0, 0), (p, p)), 'wrap')
        a = noise((h-2*p, w), cell, seed, oct, wrap=0, aniso=aniso); return np.pad(a, ((p, p), (0, 0)), 'wrap')
    # ---- stem: 1 px = 7.55*SS px/mm along
    U, V = strip('STEM'); s = V*STEM_LEN; phi = U*2*np.pi+SEAM; mm = 2040/270*SS; W = lambda *a, **k: wrapnoise('STEM', *a, **k)
    n1, n2, n3 = W(26*mm, 201, 3, (2.0, .28)), W(4*mm, 202, 3, (3.0, .5)), W(.7*mm, 203, 2); fib = W(.9*mm, 204, 3, (14, .5))
    sun = .5+.5*np.cos(phi-LIGHT_AZ+.35*n1)
    c = np.empty(U.shape+(3,), np.float32); c[:] = lin((112, 138, 74)); c = over(c, lin((88, 116, 62)), np.clip(.35+.35*n1+.2*fib, 0, .85)); c = over(c, lin((140, 160, 98)), .30*np.clip(fib, 0, 1))
    br = np.clip(smooth(.10, 1.0, sun+.20*n2+.22*n1)*np.interp(s, [0, .03, .10, .27], [.62, .78, .86, 1.]), 0, 1); c = over(c, lin((132, 84, 58)), .78*br); c = over(c, lin((112, 58, 46)), .34*br*np.clip(.4+n2, 0, 1))
    c = over(c, lin((146, 158, 112)), .28*smooth(.035, 0, s)); c *= (1+.05*n3+.05*n2)[..., None]
    JOIN = lin((118, 144, 82)); c = over(c, JOIN, smooth(.0060, .0004, s)); h = (.030*fib+.05*W(3*mm, 205, 2, (8, .55)))*smooth(0, .004, s)+.008*n3
    rng = np.random.default_rng(9); L = np.c_[rng.uniform(0, 1, 420), rng.uniform(.01, 1, 420)]; lent = np.zeros(U.shape, np.float32)
    for a, b in L:                                                       # lenticels: small pale dashes
        du = (U-a+.5) % 1-.5; e = np.hypot(du*16*1.7, (V-b)*270*.8); lent = np.maximum(lent, smooth(.30, .12, e)*rng.uniform(.4, 1)) if False else np.maximum(lent, smooth(.30, .12, e))
    c = over(c, lin((172, 160, 118)), .42*lent); h += .028*lent
    for nd in NODES:                                                     # node: paler collar + dark line of the leaf scar
        d = (s-nd['s'])*1000; a = np.cos(phi-nd['az']); c = over(c, lin((150, 160, 100)), .32*np.exp(-(d/4.5)**2)); c = over(c, lin((122, 70, 54)), .5*np.exp(-((d-.6)/1.6)**2)*np.clip(a, 0, 1)); h += -.05*np.exp(-((d-2.4+1.2*a)/.35)**2)*np.clip(a+.3, 0, 1)
    ro = .50+.05*n1+.05*n3+.05*fib+.10*lent-.04*br; th = np.ones(U.shape, np.float32)
    for (ts, ta, th_h, A, B, hook) in THORNS:                            # painted on the footprint; rho 1 at the base .. 0 at the tip
        du = ((U-(ta-SEAM)/(2*np.pi)+.5) % 1-.5)*2*np.pi*STEM_R(ts); rho = np.hypot((s-ts)/A, du/B)
        a = smooth(1.42, .72, rho+.10*n2); c = over(c, lin((140, 72, 56)), .80*a); c = over(c, lin((158, 92, 68)), .55*smooth(.75, .40, rho)); c = over(c, lin((198, 172, 132)), .92*smooth(.36, .10, rho+.04*n3)); c = over(c, lin((116, 62, 44)), .45*np.exp(-((rho-.34)/.07)**2))
        ro = ro+(.42-ro)*a+.18*smooth(.36, .10, rho); th = th-.45*smooth(.8, .1, rho); h = h*(1-smooth(1.2, .8, rho)*.7)
    out['STEM'] = dict(h=h, front=c, rough=ro, thick=th, mm=mm)
    # ---- rachis: around x along
    U, V = strip('RACHIS'); phi = (U-.5)*2*np.pi; mm = 1092/110*SS; W = lambda *a, **k: wrapnoise('RACHIS', *a, **k)
    n1, n2, n3, fib = W(14*mm, 301, 3, (2, .5)), W(3*mm, 302, 3, (2, .6)), W(.5*mm, 303, 2), W(.8*mm, 304, 3, (10, .6)); top = np.exp(-(phi/.55)**2)
    c = np.empty(U.shape+(3,), np.float32); c[:] = lin((116, 140, 78)); c = over(c, lin((94, 122, 66)), np.clip(.35+.4*n1, 0, .8)); r = np.clip(.42+.40*n1+.25*n2+.30*top-.25*np.cos(phi+np.pi)*0, 0, 1); c = over(c, lin((138, 80, 60)), .62*r*np.clip(.55+.45*np.cos(phi), .12, 1)+.10); c = over(c, lin((156, 166, 112)), .35*np.exp(-((np.abs(phi)-.62)/.16)**2)); c *= (1+.05*n3)[..., None]
    out['RACHIS'] = dict(h=.022*fib+.006*n3-.10*top+.05*np.exp(-((np.abs(phi)-.62)/.2)**2), front=c, rough=.52+.05*n2+.04*n3, thick=np.full(U.shape, .85, np.float32), mm=mm)
    # ---- hip: v (x) from the pedicel to the rim, u (y) around
    A, B = strip('HIP'); prof = A; around = B; W = lambda *a, **k: wrapnoise('HIP', *a, ax=0, **k); mm = 326/28*SS
    n1, n2, n3, fib = W(8*mm, 401, 3, (.8, 2)), W(2*mm, 402, 3), W(.4*mm, 403, 2), W(.7*mm, 404, 3, (.5, 8))
    c = np.empty(A.shape+(3,), np.float32); c[:] = lin((104, 138, 76)); c = over(c, lin((130, 160, 96)), np.clip(.35+.35*n1+.2*fib, 0, .8)); sun = .5+.5*np.cos(around*2*np.pi-LIGHT_AZ+.4*n1); c = over(c, lin((134, 88, 66)), .42*smooth(.6, 1, sun+.1*n2)*smooth(.75, .3, prof)); c = over(c, lin((92, 122, 66)), .4*smooth(.62, .74, prof)*smooth(.92, .8, prof)); c *= (1+.04*n3+.05*n2)[..., None]
    rng = np.random.default_rng(4); sp = np.zeros(A.shape, np.float32)
    for a, b in np.c_[rng.uniform(0, 1, 90), rng.uniform(0, 1, 90)]: du = (around-a+.5) % 1-.5; sp = np.maximum(sp, smooth(.26, .1, np.hypot(du*28, (prof-b)*16)))
    c = over(c, lin((124, 66, 54)), .6*sp); c = over(c, JOIN, smooth(.20, .02, prof)); out['HIP'] = dict(h=.012*fib+.02*n2+.004*n3+.03*sp, front=c, rough=.43+.05*n2+.05*n3, thick=np.ones(A.shape, np.float32), mm=mm)
    # ---- stipule wing: u across from the rachis (0) to the free edge (1), v from the base to the free tip
    U, V = strip('STIP'); sh = U.shape; mm = 286/17*SS; n1, n2, n3 = noise(sh, 5*mm, 501, 3), noise(sh, 1.2*mm, 502, 3), noise(sh, .35*mm, 503, 2); X, Y = U*4, V*17; vn = np.full(sh, 9., np.float32)
    for q in np.linspace(.4, 16, 15): vn = np.minimum(vn, np.abs(Y-q-X*1.35-.22*X**2+.12*n2))
    c = np.empty(sh+(3,), np.float32); c[:] = lin((126, 150, 90)); c = over(c, lin((150, 166, 110)), np.clip(.4+.3*n1, 0, .8)); c = over(c, lin((100, 128, 72)), .4*smooth(.09, .3, vn)); c = over(c, lin((168, 176, 126)), .4*smooth(.14, .03, vn)); c = over(c, lin((142, 74, 62)), np.clip(.70*smooth(.62, 1.0, U)+.45*smooth(.7, 1, V)+.12*n1, 0, .8)); c *= (1+.05*n3)[..., None]
    out['STIP'] = dict(h=-.05*g2(vn, .14)+.008*n3+.03*n2, front=c, rough=.55+.05*n3, thick=.22+.25*smooth(.16, .03, vn), mm=mm)
    # ---- cut face
    U, V = strip('CUT'); X, Y = U*2-1, V*2-1; r = np.hypot(X, Y); a = np.arctan2(Y, X); sh = U.shape; n3 = noise(sh, 6, 602, 2); n2 = noise(sh, 40, 601, 3); ray = np.sin(a*38+3*n2)
    c = np.empty(sh+(3,), np.float32); c[:] = lin((214, 214, 176)); c = over(c, lin((172, 190, 122)), smooth(.52, .62, r+.02*n2)); c = over(c, lin((196, 204, 150)), .5*smooth(.60, .64, r)*(ray > 0)); c = over(c, lin((112, 142, 74)), smooth(.80, .86, r+.02*n2)); c = over(c, lin((104, 84, 54)), .8*smooth(.95, .99, r)); c *= (1+.06*n3+.03*n2)[..., None]
    out['CUT'] = dict(h=.02*n3+.03*n2-.05*smooth(.55, .3, r), front=c, rough=.38+.06*n2, thick=np.ones(sh, np.float32), mm=106/5.4*SS)
    U, V = strip('HAIR'); sh = U.shape; c = np.empty(sh+(3,), np.float32); c[:] = lin((150, 150, 104)); c = over(c, lin((132, 46, 44)), smooth(.62, .74, U)); out['HAIR'] = dict(h=np.zeros(sh, np.float32), front=c, rough=np.full(sh, .35, np.float32), thick=np.full(sh, .3, np.float32), mm=20*SS)
    for k in out: out[k]['back'] = out[k]['front']; out[k]['hgeo'] = np.zeros_like(out[k]['h'])
    return out

# ------------------------------------------------------------------ Cycles bake (selected to active)
def bake(tile, d):
    """displace a dense sheet with d['h'], bake it on the smooth sheet d['hgeo'] with the atlas uv. -> normal, ao, curv (final px, tile orientation)"""
    import bpy
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = THREADS
    H, W = d['h'].shape; mm = d['mm'] if 'mm' in d else Raster(tile).p; fw, fh = W//SS, H//SS
    def sheet(name, z, step):
        ys, xs = np.arange(0, H+step, step).clip(0, H), np.arange(0, W+step, step).clip(0, W); gx, gy = np.meshgrid(xs, ys)
        zz = map_coordinates(z.astype(np.float32), [gy.ravel()-.5, gx.ravel()-.5], order=1, mode='nearest')
        n, m = len(ys), len(xs); v = np.c_[gx.ravel()/mm, (H-gy.ravel())/mm, zz].astype(np.float32)*.1                     # 1 unit = 10 mm
        i = np.arange(n*m).reshape(n, m); q = np.c_[i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(), i[:-1, :-1].ravel()]
        me = bpy.data.meshes.new(name); me.from_pydata(np.zeros((0, 3)), [], []); me.clear_geometry(); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype(np.int32)); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32))
        uvl = me.uv_layers.new(name='UVMap'); uvv = np.c_[gx.ravel()/W, 1-gy.ravel()/H][q.ravel()]; uvl.data.foreach_set('uv', uvv.ravel().astype(np.float32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(q), bool)); me.validate()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
    hi = sheet('hi', d['h'], 3 if tile in TILES else 1); lo = sheet('lo', d['hgeo'], 10 if tile in TILES else 8)
    m = bpy.data.materials.new('b'); m.use_nodes = True; nt = m.node_tree; img = bpy.data.images.new('t', fw, fh, float_buffer=True, is_data=True); tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn; lo.data.materials.append(m)
    mh = bpy.data.materials.new('h'); mh.use_nodes = True; nh = mh.node_tree; nh.nodes.clear(); out = nh.nodes.new('ShaderNodeOutputMaterial'); em = nh.nodes.new('ShaderNodeEmission'); ge = nh.nodes.new('ShaderNodeNewGeometry'); nh.links.new(ge.outputs['Pointiness'], em.inputs['Color']); nh.links.new(em.outputs[0], out.inputs[0]); hi.data.materials.append(mh)
    for o in (hi, lo): o.select_set(True)
    bpy.context.view_layer.objects.active = lo
    sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .16
    res = {}
    for typ, spp in (('NORMAL', 12), ('EMIT', 4), ('AO', 40)):
        sc.cycles.samples = spp; sc.cycles.use_denoising = False
        bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=.08, max_ray_distance=.3, margin=0, normal_space='TANGENT', use_clear=True)
        a = np.empty(fw*fh*4, np.float32); img.pixels.foreach_get(a); res[typ] = a.reshape(fh, fw, 4)[::-1, :, :3].copy()
    print(f'   {tile} baked in {time.time()-t0:.0f} s ({len(hi.data.polygons)*2} tris)', flush=True)
    return res['NORMAL'], res['AO'][..., 0], res['EMIT'][..., 0]

def fallback(d, tile):
    mm = d['mm'] if 'mm' in d else Raster(tile).p; g = d['h']-d['hgeo']; gy, gx = np.gradient(g*mm); n = np.dstack([-gx, gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2)[..., None]; n = down(n)*.5+.5
    return n.astype(np.float32), np.ones(n.shape[:2], np.float32), np.full(n.shape[:2], .5, np.float32)
def down(a): h, w = a.shape[:2]; return cv2.resize(a.astype(np.float32), (w//SS, h//SS), interpolation=cv2.INTER_AREA)

THREADS = 2
def main():
    a = sys.argv[1:]; only = a[a.index('--only')+1:] if '--only' in a else None; nobake = '--nobake' in a
    global THREADS
    if '--threads' in a: THREADS = int(a[a.index('--threads')+1])
    os.makedirs(TEX, exist_ok=True); os.makedirs(CACHE, exist_ok=True)
    jobs = [t for t in list(TILES)+['STRIPS'] if only is None or t in only]
    for t in jobs:
        print(t, flush=True); D = build_strips() if t == 'STRIPS' else {t: build_leaflet(t) if t in LEAF else build_sepal(t)}
        for name, d in D.items():
            key = hashlib.sha1(np.round(d['h'][::3, ::3], 5).tobytes()+np.round(d['hgeo'][::3, ::3], 5).tobytes()).hexdigest(); bf = f'{CACHE}/bake_{name}.npz'; old = np.load(bf) if os.path.exists(bf) else None
            if old is not None and str(old['key']) == key: nrm, ao, cur = [old[k].astype(np.float32) for k in ('n', 'a', 'c')]          # relief unchanged: only the paint is new
            elif nobake: nrm, ao, cur = fallback(d, name)
            else: nrm, ao, cur = bake(name, d); np.savez(bf, key=key, n=nrm.astype(np.float16), a=ao.astype(np.float16), c=cur.astype(np.float16))
            cav = np.clip(1-(.5-cur)*2.2, .55, 1.12); aof = np.clip(ao, 0, 1)**1.1; f = down(d['front']); b = down(d['back'])
            sh = (.80+.20*aof)*np.clip(1-(.5-cur)*.9, .82, 1.08); f = f*sh[..., None]; b = b*np.clip(1+(.5-cur)*.6, .9, 1.1)[..., None] if name in TILES else f          # a little cavity in the colour
            r = np.clip(down(d['rough'])+.10*(1-aof), .2, .95); t2 = np.clip(down(d['thick']), 0, 1)
            pk = dict(front=srgb(f), back=srgb(b), normal=nrm, orm=np.dstack([np.clip(aof*np.minimum(cav, 1), 0, 1), r, t2]))
            if name in TILES and TILES[name][5] == 'right':
                pk = {k: np.rot90(v, -1).copy() for k, v in pk.items()}
                n = pk['normal']*2-1; pk['normal'] = np.dstack([n[..., 1], -n[..., 0], n[..., 2]])*.5+.5                 # turn the tangent vectors with the picture
            np.savez_compressed(f'{CACHE}/tile_{name}.npz', **{k: v.astype(np.float16) for k, v in pk.items()})
    # assemble
    base = dict(front=srgb(lin((76, 106, 72))), back=srgb(lin((130, 150, 114))), normal=np.array([.5, .5, 1]), orm=np.array([1, .5, .3])); at = {k: np.empty((N, N, 3), np.float32) for k in base}
    for k in base: at[k][:] = base[k]
    for name, r in list(TILES.items())+list(STRIPS.items()):
        p = f'{CACHE}/tile_{name}.npz'
        if not os.path.exists(p): print('missing', name); continue
        z = np.load(p); x0, y0, w, h = r[:4]
        for k in base: at[k][y0:y0+h, x0:x0+w] = z[k]
    rng = np.random.default_rng(1); 
    for k, v in at.items(): cv2.imwrite(f'{TEX}/rose_leaf_{k}.png', np.clip(np.round(v[..., ::-1]*255+(rng.random(v.shape)-.5)*.6), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 7])
    print('atlas written', flush=True)

if __name__ == '__main__': main()
