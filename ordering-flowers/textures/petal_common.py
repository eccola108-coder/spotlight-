"""petal_common - reusable parts of the petal texture generators (rose first; carnation, daisy, sunflower, tulip later).

Everything is computed from zero with numpy/scipy/numba, no source pictures. Seeded, deterministic.

Spaces: "tile" X in [-.5,.5], Y in [0,1] (see blender/petalnet.py); "mm" = tile * tile size, x right, y up (0 = claw).
Arrays are images: row 0 = tip side (Y=1), so row = (mm - y)/px. Heights are in mm, + = towards the FRONT (adaxial) viewer.

  Tile            pixel grid of one variant: mask, signed distance to the rim, growth field (fan of the veins)
  grow_veins      growing fan venation: forking tips on a front, marginal loops, bridges, pipe-model radii
  raster_veins    vein coverage maps (max-blended soft lines) and distance to the nearest vein
  wrinkles        sparse oriented Gabor noise: lens-shaped folds that follow the veins
  lic             line integral convolution: pigment streaks along the veins
  crease          one long fold along a kinked line
  oklab_ramp      colour gradients mixed in OKLab
  pack_atlas, unpack, save8, save16, extend     atlas layout of CONTRACT.md + bleed
  normal_from_height, cavity
  bake_tiles      Blender/Cycles selected-to-active baking of all tiles into atlas images
"""
import os, sys
import numpy as np
import cv2, numba
from numba import njit, prange
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender'))
numba.set_num_threads(min(2, numba.get_num_threads())); cv2.setNumThreads(2)
OUT = '/home/user/of-work/build/tex'

def smooth(e0, e1, x):
    t = np.clip((x-e0)/(e1-e0), 0, 1); return t*t*(3-2*t)
def blur(a, s):                          # gaussian, sigma in px
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), float(s), borderType=cv2.BORDER_REPLICATE)

# ---------------------------------------------------------------- noise
def noise(res, scale_px, rng, stretch=1.):
    """band-limited gaussian noise, unit variance, tileable; feature size ~ scale_px (y stretched by `stretch`)"""
    fx = np.fft.rfftfreq(res)[None]*scale_px; fy = np.fft.fftfreq(res)[:, None]*scale_px*stretch
    f = np.hypot(fx, fy); F = np.fft.rfft2(rng.standard_normal((res, res)))
    n = np.fft.irfft2(F*np.exp(-(f/.55)**2), s=(res, res)); n -= n.mean(); return (n/n.std()).astype(np.float32)
def fbm(res, scale_px, rng, octaves=4, gain=.5):
    o = sum(gain**i*noise(res, scale_px/2**i, rng) for i in range(octaves)); return o/o.std()
def noise_lo(res, scale_px, rng, **k):
    """same as noise() for big features, made on a small grid (fast)"""
    r = max(64, int(np.ceil(res/max(1, scale_px/8)))); r = min(r, res)
    return cv2.resize(noise(r, scale_px*r/res, rng, **k), (res, res), interpolation=cv2.INTER_CUBIC)

# ---------------------------------------------------------------- tile
class Tile:
    def __init__(self, shape, k, res=2048, claw_y=.30, up=.35):
        """claw_y: below this height the sides give no veins off; up: 0 = veins meet the rim at right angles, 1 = straight up"""
        self.shape, self.k, self.res = shape, k, res
        self.mm = shape.tile*1000; self.px = self.mm/res                    # mm per pixel
        c = (np.arange(res)+.5)*self.px
        self.x, self.y = np.meshgrid((c-self.mm/2).astype(np.float32), (self.mm-c).astype(np.float32))
        self.outline = shape.outline(k, 4001)*self.mm
        P = np.c_[(self.outline[:, 0]+self.mm/2)/self.px-.5, (self.mm-self.outline[:, 1])/self.px-.5]
        pad = res//4; m = np.zeros((res+pad, res), np.uint8)
        cv2.fillPoly(m, [np.round(P*256).astype(np.int32)], 1, shift=8)
        m[res-1:] = m[res-2]                                                 # claw continues downwards: no rim at Y=0
        din = cv2.distanceTransform(m, cv2.DIST_L2, cv2.DIST_MASK_PRECISE); dout = cv2.distanceTransform(1-m, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
        self.sd = blur(np.where(m > 0, din-.5, .5-dout), 1.2)[:res]*self.px   # mm, + inside
        self.mask = m[:res] > 0
        self._field(claw_y, up)
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(self.outline, axis=0).T))]; self.arc = s
    def _field(self, claw_y, up):
        n = 200; m = cv2.resize(self.mask.astype(np.float32), (n, n), interpolation=cv2.INTER_AREA) > .5
        idx = -np.ones((n+2, n+2), int); r, c = np.nonzero(m); N = len(r); idx[r+1, c+1] = np.arange(N)
        yy = 1-(r+.5)/n; I, J, W = [], [], []; b = np.zeros(N); D = np.zeros(N)
        for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            j = idx[r+1+dr, c+1+dc]; ok = j >= 0
            I.append(np.arange(N)[ok]); J.append(j[ok]); W.append(-np.ones(ok.sum())); D += ok
            o = ~ok & ~((r == n-1) & (dr == 1))
            w = smooth(claw_y-.12, claw_y+.18, yy)*o; D += w; b += w           # rim: phi=1 (Robin towards the claw)
            z = ~ok & (r == n-1) & (dr == 1); D += z                           # claw base: phi=0
        A = csr_matrix((np.r_[D, np.concatenate(W)], (np.r_[np.arange(N), np.concatenate(I)], np.r_[np.arange(N), np.concatenate(J)])), (N, N))
        phi = np.zeros((n, n)); phi[r, c] = spsolve(A.tocsr(), b)
        ii = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True); phi = phi[ii[0], ii[1]]
        gy, gx = np.gradient(ndi.gaussian_filter(phi, 1.5)); mm = ndi.binary_erosion(m, iterations=3, border_value=0)
        g = np.stack([gx, -gy], -1); g /= np.linalg.norm(g, axis=-1, keepdims=True)+1e-9
        g = g*(1-up)+np.array([0, up]); g /= np.linalg.norm(g, axis=-1, keepdims=True)+1e-9
        ii = ndi.distance_transform_edt(~mm, return_distances=False, return_indices=True); g = g[ii[0], ii[1]]
        g = np.stack([ndi.gaussian_filter(g[..., i], 2) for i in (0, 1)], -1)
        g = cv2.resize(g.astype(np.float32), (self.res, self.res), interpolation=cv2.INTER_LINEAR)
        self.dir = g/np.linalg.norm(g, axis=-1, keepdims=True)                 # unit vectors (x right, y up)
        self.phi = cv2.resize(phi.astype(np.float32), (self.res, self.res), interpolation=cv2.INTER_CUBIC)
    def rc(self, p):
        p = np.atleast_2d(p)
        return (np.clip(((self.mm-p[:, 1])/self.px).astype(int), 0, self.res-1), np.clip(((p[:, 0]+self.mm/2)/self.px).astype(int), 0, self.res-1))
    def at(self, a, p): return a[self.rc(p)]
    def scatter(self, rng, n, density=None, inset=-1.):
        """n random points (mm), by an optional density map 0..1, inside the rim by `inset` mm"""
        out = []; got = 0
        while got < n:
            p = np.c_[rng.uniform(-self.mm/2, self.mm/2, 4*n), rng.uniform(0, self.mm, 4*n)]
            ok = self.at(self.sd, p) > inset
            if density is not None: ok &= rng.random(4*n) < self.at(density, p)
            out.append(p[ok]); got += ok.sum()
        return np.concatenate(out)[:n]
    def extend(self, a, inset=.03):
        """values outside the outline = value of the nearest point just inside (bleed)"""
        src = self.sd > inset
        if not hasattr(self, '_ext'): self._ext = {}
        if inset not in self._ext: self._ext[inset] = ndi.distance_transform_edt(~src, return_distances=False, return_indices=True).astype(np.int16)
        i = self._ext[inset]; return a[i[0], i[1]]

# ---------------------------------------------------------------- veins
def grow_veins(t, rng, n_main=9, gap=(2.5, 1.35), step=.22, claw=.78, fork_angle=.42, relax=2.4, wander=.10, stop=(.7, 1.6),
               bridges=.10, loops=.9, stubs=.5, warp=(.30, 5.), pipe=2.35, r0=.020):
    """Growth of a fan venation. n_main tips start in the claw and advance together, front by front, up the growth potential phi.
    Each tip follows the field, keeps away from its two neighbours, wanders a little, FORKS when the blade has widened so much that the
    gap to its neighbours exceeds gap[0] (claw) .. gap[1] (rim) mm, and joins its neighbour when squeezed. Before the rim the ends are
    joined by arcs; thin oblique bridges link neighbours. Radii by the pipe model r^pipe = sum r_child^pipe.
    -> dict(P0,P1,w0,w1,order): segments in mm; order 0 = tree, 1 = loops, bridges and stubs"""
    w = float(t.shape.half(t.k, np.array([.02]), 1)[0])*t.mm*claw
    s = np.linspace(-1, 1, n_main)+rng.uniform(-.3, .3, n_main)/n_main*2
    pos = [np.array([x*w, .05]) for x in np.sign(s)*np.abs(s)**1.1]; par = [-1]*n_main; extra = []
    gy, gx = np.gradient(cv2.resize(t.phi, (256, 256), interpolation=cv2.INTER_AREA)); q = 256/t.mm
    G = np.stack([gx*q, -gy*q], -1).astype(np.float32)
    def grad(p): return np.stack([ndi.map_coordinates(G[..., i], [(t.mm-p[:, 1])*q-.5, (p[:, 0]+t.mm/2)*q-.5], order=1, mode='nearest') for i in (0, 1)], -1)
    tips = [dict(n=i, lat=0., ou=0., thr=rng.uniform(.8, 1.25), stop=rng.uniform(*stop), bd=rng.uniform(1, 6)) for i in range(n_main)]
    done, pend = [], []; phi = 0.
    for it in range(4000):
        live = [T for T in tips if not T.get('end')]
        if not live: break
        P = np.array([pos[T['n']] for T in tips]); F = t.at(t.dir, P); g = (grad(P)*F).sum(1).clip(.002, None)
        ph = t.at(t.phi, P); dphi = step*np.min(g[[not T.get('end', False) for T in tips]])*1.5
        N = np.c_[-F[:, 1], F[:, 0]]                                          # left
        new = []; phi += dphi
        for i, T in enumerate(tips):
            if T.get('end'): new.append(T); continue
            h = float(np.clip((phi-ph[i])/g[i], 0, step))
            if h < .02: new.append(T); continue
            gl = np.linalg.norm(P[i]-P[i-1]) if i else 2*max(.3, t.at(t.sd, P[i])[0]); gr = np.linalg.norm(P[i+1]-P[i]) if i < len(tips)-1 else 2*max(.3, t.at(t.sd, P[i])[0])
            sl = -(P[i-1]-P[i])@-N[i] if i and not tips[i-1].get('end') else gl; sr = (P[i+1]-P[i])@-N[i] if i < len(tips)-1 and not tips[i+1].get('end') else gr   # signed side gaps
            T['ou'] += (-T['ou']*h/1.8+rng.normal(0, 1)*np.sqrt(2*h/1.8)); T['lat'] *= np.exp(-h/relax)
            eq = np.clip((gl-gr)/(gl+gr+.3), -1, 1)*.26+.9*(np.exp(-max(sr, 0)/.45)-np.exp(-max(sl, 0)/.45))   # towards the wider side, away from a close neighbour
            d = F[i]+N[i]*(T['lat']+wander*T['ou']+eq); d /= np.linalg.norm(d); p = P[i]+h*d
            pos.append(p); par.append(T['n']); T['n'] = len(pos)-1; T['age'] = T.get('age', 0)+h; sdp = float(t.at(t.sd, p)[0])
            if sdp < T['stop'] or p[1] > t.mm-.5: T['end'] = True; new.append(T); continue
            # oblique bridges: started here, finished by the neighbour a little later
            T['bd'] -= h*bridges*10/2.2
            if T['bd'] < 0 and T['age'] > 1:
                T['bd'] = rng.exponential(2.2)+.6; sd = -1 if rng.random() < .5 else 1
                if 0 <= i+sd < len(tips) and .5 < (gl if sd < 0 else gr) < 3.4: pend.append([T['n'], tips[i+sd], (gl if sd < 0 else gr)*rng.uniform(.5, 1.6)])
            local = gap[0]+(gap[1]-gap[0])*float(smooth(.35, 1., phi))
            if T['age'] > 1.1 and (gl+gr)/2 > local*T['thr'] and sdp > 2.0:
                u = rng.uniform(.25, .75); a = T.copy(); b = T.copy()         # uneven fork
                for Z, sg, f in ((a, 1, u), (b, -1, 1-u)): Z.update(lat=T['lat']*.5+sg*fork_angle*2*f*rng.uniform(.8, 1.2), age=0., thr=rng.uniform(.8, 1.25), stop=rng.uniform(*stop), ou=T['ou']*.4, bd=rng.uniform(.8, 5))
                T['sub'] = (a, b); new += [a, b]
            elif (min(gl, gr) < .3 or min(sl, sr) < .12) and T['age'] > 1.5 and 0 < i < len(tips)-1:   # squeezed: join the neighbour
                j = i-1 if min(sl, gl) < min(sr, gr) else i+1; extra.append((T['n'], tips[j]['n'])); T['end'] = True; T['dead'] = True
            else: new.append(T)
        # tips stay sorted from left to right: a fork puts its left child first
        tips = new
        for B in pend[:]:
            Z = B[1]
            while 'sub' in Z: Z = Z['sub'][int(rng.random() < .5)]
            B[1] = Z; B[2] -= step*.8
            if Z.get('end'): pend.remove(B)
            elif B[2] <= 0: extra.append((B[0], Z['n'])); pend.remove(B)
    P = np.array(pos); par = np.array(par); N = len(P); R = np.full(N, 0.); nch = np.bincount(par[par >= 0], minlength=N)
    for i in range(N-1, -1, -1):
        if nch[i] == 0: R[i] = r0**pipe
        if par[i] >= 0: R[par[i]] += R[i]
    R = R**(1/pipe); main = -np.ones(N, int)
    for i in range(N):
        p = par[i]
        if p >= 0 and (main[p] < 0 or R[i] > R[main[p]]): main[p] = i
    for _ in range(8):
        j = (par >= 0) & (main >= 0); Q = P.copy(); Q[j] = .5*P[j]+.25*(P[par[j]]+P[main[j]]); P = Q
    segs = [(P[par[i]], P[i], min(R[par[i]], R[i]*1.3), R[i], 0) for i in range(N) if par[i] >= 0]
    def curve(a, b, c, r, n=8):
        u = np.linspace(0, 1, n+1)[:, None]; C = (1-u)**2*a+2*u*(1-u)*c+u*u*b
        if t.at(t.sd, C).min() > .12: segs.extend((C[j], C[j+1], r, r, 1) for j in range(n))
        return C
    E = [T['n'] for T in tips if not T.get('dead')]
    for a, b in zip(E[:-1], E[1:]):                                           # marginal loops
        g = np.linalg.norm(P[a]-P[b])
        if .25 < g < 4.5 and rng.random() < loops:
            m = (P[a]+P[b])/2; C = curve(P[a], P[b], m+t.at(t.dir, m)[0]*(g*rng.uniform(.25, .6)+.2), r0*.95)
            for c in C[2:-2:2]:
                if rng.random() < stubs: e = c+t.at(t.dir, c)[0]*rng.uniform(.25, .7)+rng.normal(0, .12, 2); curve(c, e, (c+e)/2+rng.normal(0, .06, 2), r0*.7, 4)
    for a, b in extra:
        g = np.linalg.norm(P[a]-P[b]); m = (P[a]+P[b])/2+t.at(t.dir, P[a])[0]*g*rng.uniform(-.05, .25); curve(P[a], P[b], m, r0*.85, 6)
    P0, P1, w0, w1, od = [np.array(z) for z in zip(*segs)]
    wx, wy = [noise_lo(t.res, warp[1]/t.px, rng)*warp[0] for _ in range(2)]
    P0, P1 = [np.c_[p[:, 0]+t.at(wx, p)*smooth(1, 8, p[:, 1]), p[:, 1]+t.at(wy, p)*smooth(1, 8, p[:, 1])] for p in (P0, P1)]
    return dict(P0=P0, P1=P1, w0=w0, w1=w1, order=od)

@njit(cache=True)
def _lines(out, a, b, w0, w1, amp, mm, px):
    H, W = out.shape
    for i in range(len(a)):
        w = max(w0[i], w1[i])*2.6+px
        c0 = int((min(a[i, 0], b[i, 0])-w+mm/2)/px); c1 = int((max(a[i, 0], b[i, 0])+w+mm/2)/px)+1
        r0 = int((mm-max(a[i, 1], b[i, 1])-w)/px); r1 = int((mm-min(a[i, 1], b[i, 1])+w)/px)+1
        dx, dy = b[i, 0]-a[i, 0], b[i, 1]-a[i, 1]; L = dx*dx+dy*dy+1e-12
        for r in range(max(r0, 0), min(r1, H)):
            y = mm-(r+.5)*px
            for c in range(max(c0, 0), min(c1, W)):
                x = (c+.5)*px-mm/2; u = ((x-a[i, 0])*dx+(y-a[i, 1])*dy)/L; u = min(1., max(0., u))
                d2 = (x-a[i, 0]-u*dx)**2+(y-a[i, 1]-u*dy)**2; q = w0[i]*(1-u)+w1[i]*u
                v = amp[i]*np.exp(-d2/(q*q))
                if v > out[r, c]: out[r, c] = v
def raster_veins(t, V, width=1., floor=.03, amp=lambda r: r):
    """max-blended soft lines: half width = r*width+floor mm, strength amp(r)"""
    o = np.zeros((t.res, t.res), np.float32); r = (V['w0']+V['w1'])/2
    _lines(o, V['P0'], V['P1'], V['w0']*width+floor, V['w1']*width+floor, np.asarray(amp(r), float)*np.ones(len(r)), t.mm, t.px); return o
def vein_distance(t, V, min_r=0.):
    m = np.ones((t.res, t.res), np.uint8); j = (V['w0']+V['w1'])/2 >= min_r
    for a, b in zip(V['P0'][j], V['P1'][j]):
        q = [tuple(int(z) for z in np.round(np.array([(p[0]+t.mm/2)/t.px-.5, (t.mm-p[1])/t.px-.5])*16)) for p in (a, b)]
        cv2.line(m, q[0], q[1], 0, 1, cv2.LINE_8, 4)
    return cv2.distanceTransform(m, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)*t.px

# ---------------------------------------------------------------- wrinkles, streaks, creases
@njit(cache=True)
def _gabor(out, x, y, cs, sn, lam, sl, sw, ph, amp, bend, snake, mm, px, wrap):
    H, W = out.shape
    for i in range(len(x)):
        R = 2.5*max(sl[i], sw[i]); k = 2*np.pi/lam[i]; ia = 1/sl[i]**2; ib = 1/(sw[i]+2.5*abs(bend[i])*sl[i]+.4*abs(snake[i]))**2
        c0 = int(np.floor((x[i]-R+mm/2)/px)); c1 = int(np.ceil((x[i]+R+mm/2)/px)); r0 = int(np.floor((mm-y[i]-R)/px)); r1 = int(np.ceil((mm-y[i]+R)/px))
        for r in range(r0, r1):
            if not wrap and (r < 0 or r >= H): continue
            dy = mm-(r+.5)*px-y[i]
            # columns inside the (widened) ellipse only
            A = cs[i]*cs[i]*ia+sn[i]*sn[i]*ib; B = cs[i]*sn[i]*dy*(ia-ib); C = dy*dy*(sn[i]*sn[i]*ia+cs[i]*cs[i]*ib)-6.2; D = B*B-A*C
            if D <= 0: continue
            D = np.sqrt(D); m = x[i]+mm/2; ca = max(c0, int((m+(-B-D)/A)/px)-1); cb = min(c1, int((m+(-B+D)/A)/px)+2)
            for c in range(ca, cb):
                if not wrap and (c < 0 or c >= W): continue
                dx = (c+.5)*px-mm/2-x[i]; p = dx*cs[i]+dy*sn[i]; q = -dx*sn[i]+dy*cs[i]
                q += bend[i]*p*p/sl[i]+snake[i]*np.sin(2.2*p/sl[i]+ph[i]*3)
                e = (p/sl[i])**2+(q/sw[i])**2
                if e < 6.2: out[r % H, c % W] += amp[i]*np.exp(-.5*e)*np.cos(k*q+ph[i])
def wrinkles(t, rng, lam=(.8, 1.8), length=(1.4, 2.6), width=.62, per_mm2=1.1, spread=.16, density=None, bend=.12, snake=.10, inset=-1.5, div=1):
    """sparse oriented Gabor noise, ~unit variance where the density is 1. lam: wave length range (mm) across the veins;
    length: half length of one fold in units of lam; spread: scatter of the angle (rad); div: work on a grid div times coarser"""
    n = int(per_mm2*t.mm*t.mm*.62); p = t.scatter(rng, n, density, inset); L = np.exp(rng.uniform(np.log(lam[0]), np.log(lam[1]), n))
    F = t.at(t.dir, p); th = np.arctan2(F[:, 1], F[:, 0])+rng.normal(0, spread, n); sl = L*rng.uniform(*length, n); sw = L*width*rng.uniform(.7, 1.3, n)
    o = np.zeros((t.res//div, t.res//div), np.float32)
    _gabor(o, p[:, 0], p[:, 1], np.cos(th), np.sin(th), L, sl, sw, rng.uniform(0, 6.283, n), rng.choice([-1., 1.], n)*rng.uniform(.5, 1.4, n)*(L/lam[1])**.6,
           rng.normal(0, bend, n), rng.normal(0, snake, n)*L, t.mm, t.px*div, False)
    if div > 1: o = cv2.resize(o, (t.res, t.res), interpolation=cv2.INTER_CUBIC)
    s = o[(t.sd > 0) & (density > min(.5, .6*density.max()) if density is not None else True)].std(); return o/(s+1e-9)
def crumple(g, sharp=.5):
    """wave -> crumpled skin: broad shallow valleys, narrow soft crests (zero mean, unit variance)"""
    r = np.exp(sharp*2.1*np.tanh(g/2.1)); r -= r.mean(); return r/r.std()

@njit(cache=True, parallel=True)
def _lic(n, u, v, L, seedless):
    H, W = n.shape; o = np.zeros_like(n)
    for r in prange(H):
        for c in range(W):
            s = n[r, c]; ws = 1.
            for sg in (-1., 1.):
                x, y = c+.5, r+.5
                for i in range(1, L+1):
                    ci, ri = min(max(int(x), 0), W-1), min(max(int(y), 0), H-1)
                    x += sg*u[ri, ci]; y -= sg*v[ri, ci]
                    ci, ri = min(max(int(x), 0), W-1), min(max(int(y), 0), H-1)
                    w = 1-i/(L+1.); s += w*n[ri, ci]; ws += w
            o[r, c] = s/ws
    return o
def lic(t, nz, length_mm, div=1, spread=0., rng=None):
    """streaks of `nz` along the growth field; length_mm = half length; div = work on a smaller grid"""
    n = cv2.resize(nz, None, fx=1/div, fy=1/div, interpolation=cv2.INTER_AREA) if div > 1 else nz
    d = cv2.resize(t.dir, (n.shape[1], n.shape[0]))
    if spread:
        a = noise_lo(n.shape[0], 3/(t.px*div), rng)*spread; c, s = np.cos(a), np.sin(a); d = np.stack([d[..., 0]*c-d[..., 1]*s, d[..., 0]*s+d[..., 1]*c], -1)
    o = _lic(n.astype(np.float32), d[..., 0].astype(np.float32), d[..., 1].astype(np.float32), int(length_mm/(t.px*div)), 0)
    o = (o-o.mean())/o.std(); return cv2.resize(o, (t.res, t.res), interpolation=cv2.INTER_CUBIC) if div > 1 else o

@njit(cache=True)
def _polydist(s, u, P, S, R, mm, px):
    H, W = s.shape
    for i in range(len(P)-1):
        ax, ay, bx, by = P[i, 0], P[i, 1], P[i+1, 0], P[i+1, 1]; dx, dy = bx-ax, by-ay; L = dx*dx+dy*dy+1e-12; l = np.sqrt(L)
        for r in range(max(0, int((mm-max(ay, by)-R)/px)), min(H, int((mm-min(ay, by)+R)/px)+1)):
            y = mm-(r+.5)*px
            for c in range(max(0, int((min(ax, bx)-R+mm/2)/px)), min(W, int((max(ax, bx)+R+mm/2)/px)+1)):
                x = (c+.5)*px-mm/2; q = min(1., max(0., ((x-ax)*dx+(y-ay)*dy)/L)); d = np.hypot(x-ax-q*dx, y-ay-q*dy)
                if d < abs(s[r, c]): s[r, c] = d if (dx*(y-ay)-dy*(x-ax)) > 0 else -d; u[r, c] = S[i]+q*(S[i+1]-S[i])
def path(t, rng, start, length, turn=0., kink=.25, n=9, up=True):
    """kinked line that follows the growth field from `start` (mm); negative length runs towards the claw"""
    p = [np.array(start, float)]; h = abs(length)/n; sg = 1 if length > 0 else -1; a = 0.
    for i in range(n):
        F = t.at(t.dir, p[-1])[0]*sg; a = turn+rng.normal(0, kink); c, s = np.cos(a), np.sin(a)
        p.append(p[-1]+h*rng.uniform(.6, 1.4)*np.array([F[0]*c-F[1]*s, F[0]*s+F[1]*c]))
    return np.array(p)
def crease(t, P, w=1.2, core=.10, taper=(.25, .45), soft=.04):
    """-> (fold, line, s): fold = V-shaped valley 0..1 falling off over w mm, line = thin core 0..1, s = signed distance mm;
    soft: rounding of the bottom of the V in mm (0.04 = sharp fold, 0.4 w = gentle hollow)"""
    S = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; S /= S[-1]; R = 5*w
    # resample softly so that kinks are bends, not corners
    u = np.linspace(0, 1, 60); Q = np.c_[np.interp(u, S, P[:, 0]), np.interp(u, S, P[:, 1])]; Q = np.pad(Q, ((2, 2), (0, 0)), 'edge'); Q = sum(Q[i:i+60] for i in range(5))/5
    s = np.full((t.res, t.res), 1e3, np.float32); a = np.zeros_like(s); _polydist(s, a, Q, u, R, t.mm, t.px)
    env = smooth(0, taper[0], a)*smooth(1, 1-taper[1], a); d = np.sqrt(s*s+soft*soft)-soft
    end = np.exp(-(np.abs(s)/(2.6*w))**4)
    return (env*np.exp(-d/w)*end).astype(np.float32), (env*np.exp(-(s/core)**2)).astype(np.float32), s

# ---------------------------------------------------------------- colour
def srgb2lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)
def lin2srgb(c): c = np.clip(c, 0, None); return np.where(c <= .0031308, c*12.92, 1.055*np.maximum(c, 1e-9)**(1/2.4)-.055)
_M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
_M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
def lin2lab(c): return np.cbrt(np.clip(c@_M1.T, 0, None))@_M2.T
def lab2lin(L): return np.clip((L@np.linalg.inv(_M2).T)**3@np.linalg.inv(_M1).T, 0, 1)
def hexlab(h): h = h.lstrip('#'); return lin2lab(srgb2lin(np.array([int(h[i:i+2], 16) for i in (0, 2, 4)])/255))
def oklab_ramp(x, stops):
    """x -> OKLab image; stops [(position, '#hex'), ...]"""
    p = [s[0] for s in stops]; C = np.array([hexlab(s[1]) for s in stops]); return np.stack([np.interp(x, p, C[:, i]) for i in range(3)], -1).astype(np.float32)
def mixlab(a, h, k):
    b = hexlab(h) if isinstance(h, str) else h; k = np.clip(k, 0, 1)[..., None]; return a*(1-k)+b*k

# ---------------------------------------------------------------- relief -> maps
def normal_from_height(h, px, wrap=False):
    """OpenGL tangent normal of a height map (same unit as px); image rows go down"""
    if wrap: gx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/2; gy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))/2
    else: gy, gx = np.gradient(h)
    n = np.stack([-gx/px, gy/px, np.ones_like(h)], -1); return n/np.linalg.norm(n, axis=-1, keepdims=True)
def cavity(h, sig_px, w=None, wrap=False):
    """multi-scale signed curvature: + in valleys, - on crests, in height units"""
    w = w or [1]*len(sig_px); g = (lambda s: ndi.gaussian_filter(h, s, mode='wrap')) if wrap else (lambda s: blur(h, s))
    return sum(k*(g(s)-h) for s, k in zip(sig_px, w))/sum(w)

# ---------------------------------------------------------------- files
def shrink(a, res): return cv2.resize(a.astype(np.float32), (res, res), interpolation=cv2.INTER_AREA)
def pack_atlas(tiles, n=2):
    """list of equal square tiles, variant k at column k%n, row k//n, tip up"""
    r = tiles[0].shape[0]; A = np.zeros((n*r, n*r)+tiles[0].shape[2:], tiles[0].dtype)
    for k, T in enumerate(tiles): A[(k//n)*r:(k//n+1)*r, (k % n)*r:(k % n+1)*r] = T
    return A
def unpack(A, n=2): r = A.shape[0]//n; return [A[(k//n)*r:(k//n+1)*r, (k % n)*r:(k % n+1)*r] for k in range(n*n)]
def save8(path_, a, rng=None):
    """float 0..1 (RGB) -> 8 bit png with half-LSB dither"""
    a = np.clip(a, 0, 1)*255; d = (rng or np.random.default_rng(0)).random(a.shape)-.5
    a = np.round(np.clip(a+d*.9, 0, 255)).astype(np.uint8); cv2.imwrite(path_, a[..., ::-1] if a.ndim == 3 else a, [cv2.IMWRITE_PNG_COMPRESSION, 7])
def save16(path_, a): cv2.imwrite(path_, np.round(np.clip(a, 0, 1)*65535).astype(np.uint16))
def load(path_, linear=False):
    a = cv2.imread(path_, cv2.IMREAD_UNCHANGED); a = a[..., ::-1] if a.ndim == 3 else a; a = a.astype(np.float32)/(65535 if a.dtype == np.uint16 else 255); return srgb2lin(a) if linear else a

# ---------------------------------------------------------------- Blender baking
def bake_tiles(shape, heights, out_dir, prefix, atlas=2048, n=2, hi=1100, skirt_px=36, ao_mm=1.6, ao_samples=48, threads=2, log=print):
    """Real bake. heights: list of float32 height maps (mm, row 0 = tip) per variant, already continued beyond the outline.
    For each variant: high poly = the flat petal (+ skirt) cut from a hi x hi grid and displaced by the height; low poly =
    the real-time patch (petalnet.patch_grid) + a flat skirt for the bleed. Cycles, selected to active: tangent normal and AO.
    1 Blender unit = 1 tile, so that ray offsets are healthy. -> (normal atlas float 0..1 RGB, ao atlas float 0..1), triangle counts"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    cy = sc.cycles; cy.device = 'CPU'; cy.use_denoising = False; cy.use_adaptive_sampling = False
    sc.render.threads_mode = 'FIXED'; sc.render.threads = threads
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = ao_mm/(shape.tile*1000)
    mm = shape.tile*1000; tile = atlas//n
    def mesh(name, V, F, uv=None, mat=None):
        me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel())
        k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel())
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv[F.ravel()].astype(np.float32).ravel())
        me.update(calc_edges=True); me.validate()
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
        if mat: me.materials.append(mat)
        return o
    imgs = {}
    for typ in ('NORMAL', 'AO'):
        im = bpy.data.images.new(typ, atlas, atlas, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
        im.generated_color = (.5, .5, 1, 1) if typ == 'NORMAL' else (1, 1, 1, 1); imgs[typ] = im
    mat = bpy.data.materials.new('bake'); mat.use_nodes = True; nt = mat.node_tree; node = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = node
    tris = []
    for k, H in enumerate(heights):
        # --- high poly
        c = (np.arange(hi+1))/hi; gx, gy = np.meshgrid(c-.5, c); res = H.shape[0]
        z = ndi.map_coordinates(H, [np.clip((1-gy)*res-.5, 0, res-1), np.clip((gx+.5)*res-.5, 0, res-1)], order=1)/mm
        O = shape.outline(k, 2001); m = np.zeros((hi, hi), np.uint8)
        cv2.fillPoly(m, [np.round(np.c_[(O[:, 0]+.5)*hi-.5, O[:, 1]*hi-.5]*256).astype(np.int32)], 1, shift=8)
        g = int(np.ceil((skirt_px+6)/tile*hi)); m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*g+1, 2*g+1))) > 0
        r, q = np.nonzero(m); i = lambda a, b: a*(hi+1)+b
        F = np.c_[i(r, q), i(r, q+1), i(r+1, q+1), i(r+1, q)]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(F.shape)
        V = np.c_[gx.ravel(), gy.ravel(), z.ravel()][u]; high = mesh(f'high{k}', V, F); tris.append(2*len(F))
        # --- low poly: the real-time patch, plus a skirt ring in the same plane
        nu, nv = 25, 33; G = shape.patch_grid(k, nu, nv).reshape(-1, 2); j = np.arange(nu*nv).reshape(nv, nu)
        LF = np.c_[j[:-1, :-1].ravel(), j[:-1, 1:].ravel(), j[1:, 1:].ravel(), j[1:, :-1].ravel()]
        B = np.r_[j[0, :], j[1:, -1], j[-1, -2::-1], j[-2:0, 0]]; b = G[B]; T = np.roll(b, -1, 0)-np.roll(b, 1, 0); N = np.c_[T[:, 1], -T[:, 0]]; N /= np.linalg.norm(N, axis=1)[:, None]+1e-9
        base = b[:, 1] < 1e-6; N[base] = np.c_[np.sign(b[base, 0]), np.zeros(base.sum())]          # no skirt below the claw: that is the next tile
        s0 = len(G); ring = b+N*skirt_px/tile; ring[:, 0] = np.clip(ring[:, 0], -.4995, .4995); ring[:, 1] = np.clip(ring[:, 1], 0, .9995); G2 = np.r_[G, ring]; e = np.arange(len(B)); e2 = np.roll(e, -1)
        ok = ~(base[e] & base[e2]); LF = np.r_[LF, np.c_[B[e2], B[e], s0+e, s0+e2][ok]]; uv = np.c_[(k % n+G2[:, 0]+.5)/n, 1-(k//n+1-G2[:, 1])/n]
        low = mesh(f'low{k}', np.c_[G2, np.zeros(len(G2))], LF, uv, mat)
        bpy.ops.object.select_all(action='DESELECT'); high.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
        for typ in ('NORMAL', 'AO'):
            node.image = imgs[typ]; cy.samples = 16 if typ == 'NORMAL' else ao_samples
            kw = dict(normal_space='TANGENT', normal_r='POS_X', normal_g='POS_Y', normal_b='POS_Z') if typ == 'NORMAL' else {}
            bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=.03, max_ray_distance=.08, margin=4, margin_type='EXTEND', use_clear=False, **kw)
        log(f'  baked variant {k}: high poly {tris[-1]} triangles, low poly {2*len(LF)}')
        for ob in (high, low): me = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    out = {}
    for typ, im in imgs.items():
        a = np.empty(atlas*atlas*4, np.float32); im.pixels.foreach_get(a); out[typ] = a.reshape(atlas, atlas, 4)[::-1, :, :3].copy()
    return out['NORMAL'], out['AO'][..., 0], tris
