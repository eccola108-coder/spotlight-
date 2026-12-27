"""rose_bloom - petals of the hero rose as petal nets with bloom states.

  nice -n 10 /home/user/of-work/venv/bin/python blender/rose_bloom.py            build npz + verification
  ... rose_bloom.py --blend                                                      also the high-poly .blend (--blend --only: from the saved npz)
  ... rose_bloom.py --fast                                                       no polish, no verification (for shape work)

Method
  1. target(i,q): a parametric sheet for petal i.  Flat petal -> slab (rolled rim, creases, waves) ->
     meridian given by its tangent angle + a cross-section curve that wraps round the axis.
  2. contact solver: the bloom opens in 40 small steps; every step presses the petals apart in the
     space of the B-spline control points (a push spreads softly over the petal, like in a real one).
     Who lies outside whom is known from the phyllotaxis: layer coordinate D = index + K*azimuth/turn.
  3. six states are kept; a polish pass looks at the Catmull-Rom path BETWEEN the states and moves
     the states until the whole path is clean, thickness included.
Everything inside this file is in millimetres; the npz is in metres.
"""
import os, sys, time
os.environ.setdefault('NUMBA_NUM_THREADS', '3'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, numba as nb
from scipy.interpolate import PchipInterpolator
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from petalnet import ROSE, basis, fit_net, warp_s, warp_t

BUILD = '/home/user/of-work/build/'
P, NV, NU, S = 40, 22, 20, 6
TILE = 50.0
GOLD = np.deg2rad(137.50776)
K = 1.0                                   # layers gained per turn: makes the overlaps run as a spiral
rad = np.deg2rad
def sstep(x, a=0., b=1.): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return a+(b-a)*t

# ------------------------------------------------------------------ parameters of every petal
class Bloom:
    def __init__(self, seed=7):
        R = self.R = np.random.default_rng(seed)
        i = np.arange(P); t = self.t = i/(P-1)
        out = self.out = sstep(t, .55, .85)                       # weight of "outer petal"
        n = lambda s: np.clip(R.normal(0, 1, P), -1.7, 1.7)*s
        self.phi = i*GOLD + n(1)*rad(lerp(3, 7, out)) + 1.1+rad(60)
        # outline variants
        v = np.where(t < .36, 3, R.integers(0, 3, P)); v[R.random(P) < .12] = 3
        for a in range(P-1, P-9, -1):                             # the big outer ones: no equal neighbours
            if v[a] == 3 or (a < P-1 and v[a] == v[a+1]): v[a] = [k for k in (0, 1, 2) if a == P-1 or k != v[a+1]][R.integers(0, 2)]
        self.var = v.astype(int)
        # size, open and bud (mm)
        self.Lo = np.interp(t, [0, .15, .45, .7, .85, 1], [37, 38.5, 39.5, 42, 44, 43])*(1+n(1)*np.interp(t, [0, .4, 1], [.045, .03, .04]))
        self.Lb = np.interp(t, [0, .2, .5, .8, .88, 1], [21, 24, 30.5, 38, 41.6, 43])*(1+n(.010))
        self.so = np.interp(t, [0, .1, .25, .45, .7, 1], [14, 19, 26, 35, 43, 50])*(1+n(.07))    # width
        self.sb = np.interp(t, [0, .1, .25, .45, .7, 1], [8.5, 14, 20, 26, 31, 35])*(1+n(.02))
        self.Lo[22] *= .92; self.Lo[25] *= .95; self.Lo[38] *= .92                    # art direction: the front petals leave the heart open
        # claws on the receptacle (a low dome)
        self.rb = 6.1*np.sqrt((i+.6)/P); self.zb = 3.2*(1-(self.rb/6.1)**2)
        self._pack()
        # opening, outer petals first
        self.q0 = np.interp(i, [0, 14, 26, 33, 36, 37, 38, 39], [.40, .36, .28, .185, .115, .08, .04, 0])
        self.dq = np.interp(i, [0, 26, 33, 36, 39], [.60, .64, .68, .74, .80])
        # open meridian: tangent angle from the axis (deg) at sk
        self.sk = np.array([0, .12, .3, .5, .75, 1.])
        tt = [0, .2, .45, .62, .75, .80, 1]
        A = np.array([[10, 10, 4, 0, -2, -4], [40, 30, 12, 4, 0, 2], [66, 46, 22, 10, 7, 13], [72, 50, 25, 14, 20, 44],
                      [77, 57, 31, 24, 43, 78], [82, 64, 40, 35, 61, 97], [85, 68, 44, 40, 67, 104]], float)
        self.rt = np.interp(t, [0, .05, .1, .2, .3, .45, .6, .7, .75, .81, .9, 1], [.75, 1.8, 2.75, 4.9, 7.0, 10.8, 16, 21.5, 27, 36, 39, 42])
        self.Ao = np.stack([np.interp(t, tt, A[:, k]) for k in range(6)], 1)
        heart = 1-sstep(t, .3, .6); self.k = np.clip(np.gradient(np.log(self.rt)), .004, .7)*K/(2*np.pi)
        self.rt = self.rt*(1+n(1)*np.interp(t, [0, .1, .3, 1], [0, .05, .09, .06]))
        tilt = n(1)*np.interp(t, [0, .15, .4, .7, 1], [.5, 2.2, 3.5, 4.0, 4.0])+5*sstep(t, .35, .65)*np.cos(self.phi-rad(255))      # one side opens wider
        self.Ao += tilt[:, None]*np.array([0, .3, .8, 1, 1, 1])+R.normal(0, 1, (P, 6))*np.interp(t, [0, .2, .6, 1], [.3, 1.5, 2.8, 3.2])[:, None]*np.array([0, .3, .6, 1, 1, 1.4])
        self.dip = np.interp(t, [0, .1, .4, .6, .8], [.15, .38, .42, .25, 0])*R.uniform(.6, 1.3, P)
        for p in range(P):                                        # scale the angles so that the tip lands on its radius
            ss = np.linspace(0, 1, 121); lo, hi = lerp(.2, .90, out[p]), lerp(1.9, 1.08, out[p])
            for _ in range(40):
                m = (lo+hi)/2; r = self.rb[p]+np.mean(np.sin(rad(np.clip(PchipInterpolator(self.sk, self.Ao[p])(ss)*m, -40, 125)*(rw := lerp(.55*out[p], 1, sstep(ss, 0, .15)))+30*(1-rw))))*self.Lo[p]
                lo, hi = (m, hi) if r < self.rt[p] else (lo, m)
            self.Ao[p] = np.clip(self.Ao[p]*m, -40, 125)
        # cross-section: flattening of the arc at the claw / middle / top
        self.fl = np.stack([np.interp(t, [0, .4, .7, 1], [0, .02, .05, .10]), np.interp(t, [0, .4, .7, 1], [0, .06, .22, .30]),
                            np.interp(t, [0, .4, .7, 1], [0, .12, .38, .62])], 1)+R.normal(0, 1, (P, 3))*lerp(.015, .13, out)[:, None]
        self.twist = n(1)*rad(lerp(3, 6, out))+heart*rad(5); self.lean = n(1)*rad(lerp(4, 8, out))+heart*sstep(t, 0, .06)*rad(6)
        # rim roll: angle (deg) and width (mm): base, right shoulder, left shoulder, tip
        rr = np.interp(t, [0, .12, .3, .5, .7, 1], [4, 14, 36, 72, 115, 145])
        kind = np.array([0, 1, 2, 1, 2, 0, 2, 1, 1, 0])[(np.arange(P)*7+3) % 10]     # 0 hardly rolls, 1 one shoulder, 2 both shoulders and a point between
        left = R.random(P) < .5; big, small = R.uniform(.75, 1.15, P), R.uniform(.0, .22, P); two = kind == 2; none = kind == 0
        ar = np.where(two | ~left, big, small)*np.where(none, .3, 1); al = np.where(two, R.uniform(.55, 1.1, P), np.where(left, big, small))*np.where(none, .3, 1)
        self.rollA = np.stack([rr*R.uniform(.10, .36, P)*np.where(none, .5, 1), rr*ar, rr*al, rr*R.uniform(-.25, .12, P)], 1)
        ww = np.interp(t, [0, .3, .6, 1], [2.0, 3.6, 5.2, 6.6])
        self.rollA[22, 1] *= .4; self.rollA[24, 2] *= .4          # two rims that would roll into each other
        self.rollW = np.stack([ww*R.uniform(.7, 1.5, P), ww*R.uniform(-.3, .7, P), ww*R.uniform(-.3, .7, P), ww*R.uniform(-.25, .2, P)], 1)
        self.sh = np.stack([R.uniform(.45, .8, P), R.uniform(.45, .8, P), R.uniform(.22, .4, P), R.uniform(.22, .4, P)], 1)
        # waves and creases
        self.wa = np.interp(t, [0, .3, .6, 1], [.08, .35, .85, 1.35])*R.uniform(.5, 1.4, P)
        self.wf = np.sort(R.uniform(1.5, 7.5, (P, 3)), 1); self.wp = R.uniform(0, 6.28, (P, 3)); self.wr = R.dirichlet([1.5]*3, P)*np.array([1.3, .8, .45])
        self.cr = np.interp(t, [0, .3, .6, 1], [.1, .3, .6, .9])*R.uniform(-1.1, 1.3, (P))      # crease depth
        self.cx = R.normal(0, .22, P); self.cs = R.uniform(.07, .15, P)
        self.bow = n(1)*lerp(.2, 1.4, out)
        self.turn = np.interp(t, [0, 1], [16, 5])                  # heart unwinds a little (deg)
        self._grid()

    def _pack(self):
        """bud: petals packed like a real bud. At every height the radius of layer i holds the section area of all
        petals i.. inside it, so the belly and the closed, pointed tip follow from the petals' sizes themselves."""
        y = self.yb = np.linspace(0, 44, 89); A = np.zeros(len(y)); self.bk = []; self.br = []
        for p in range(P):
            v = self.var[p]; Yf = y/self.Lb[p]*.965; h = ROSE.half(v, np.clip(Yf, 0, .964), 1)*2*self.sb[p]/.94*lerp(.55, 1, sstep(Yf, 0, .3))
            h = h*(Yf < .985); c = lerp(.62, .45, sstep(p, 0, 6)); r = np.sqrt(.30+(A+.6*h*c)/np.pi); A = A+h*c; self.br.append(r)
        self.br = np.array(self.br); ker = np.hanning(17); ker /= ker.sum()
        for p in range(P):
            top = self.Lb[p]*1.02; r = np.interp(np.minimum(y, top), y, self.br[p]); r = np.minimum(r, np.interp(y, [0, 44], [99, 99]))
            r = np.maximum(lerp(self.rb[p], r, 1-(1-np.clip(y/11, 0, 1))**2), self.rb[p]*(1+.075*np.minimum(y, 8))*(1-sstep(y, 9, 22))); self.br[p] = np.convolve(np.pad(r, 8, 'edge'), ker, 'valid')
        # strictly growing with the index, and the spiral slope k = d ln r / d index
        for p in range(1, P):
            for m in range(1, 5):
                if p >= m: self.br[p] = np.where(y <= self.Lb[p-m]*1.01, np.maximum(self.br[p], self.br[p-m]+.05*m), self.br[p])
        self.kb = np.clip(np.gradient(np.log(self.br), axis=0), .004, .25)*K/(2*np.pi)

    def _grid(self):
        """flat coordinates of the fitting grid and the distance to a smooth copy of the outline"""
        self.a = np.linspace(0, 1, 41); self.b = np.linspace(0, 1, 45)
        BB, AA = np.meshgrid(self.b, self.a, indexing='ij')
        self.X, self.Y = ROSE.from_domain(AA, BB); self.rim = {}
        for p in range(P): self.rim[p] = self.rimfield(p, self.X, self.Y)

    def rimfield(self, p, X, Y):
        v = ROSE.variants[self.var[p]]; Ys, Yt = v['ys'], v['yt']
        th = np.linspace(0, np.pi/2, 500); y = np.r_[np.linspace(.0, Ys, 300)[:-1], Ys+(Yt-Ys)*np.sin(th)]
        r = np.where(y > Ys, (1-np.clip((y-Ys)/(Yt-Ys), 0, 1)**v['p'])**(1/v['p']), 1); h = ROSE.w(y)*.965*v['sc']*r
        O = np.r_[np.c_[h, y], np.c_[-h, y][::-1][1:]]
        sx, sy = self.so[p]/.94, self.Lo[p]/.965                  # mm per flat unit
        O = O*[sx, sy]; T = np.gradient(O, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; M = np.c_[-T[:, 1], T[:, 0]]  # inward
        ker = np.hanning(61); ker /= ker.sum(); M = np.stack([np.convolve(np.pad(M[:, c], 30, 'edge'), ker, 'valid') for c in (0, 1)], 1)
        M /= np.linalg.norm(M, axis=1)[:, None]
        Q = np.c_[X.ravel()*sx, Y.ravel()*sy]; d2 = ((Q[:, None]-O[None])**2).sum(2); j = d2.argmin(1)
        rel = Q-O[j]; d = (rel*M[j]).sum(1); d = np.sign(d)*np.sqrt(d2[np.arange(len(j)), j])
        ang = np.arctan2(Q[:, 0]/sx, Q[:, 1]/sy-.45)/(np.pi/2)
        return d.reshape(X.shape), M[j].reshape(X.shape+(2,)), ang.reshape(X.shape), (sx, sy)

    def opening(self, q): return sstep(q, self.q0, self.q0+self.dq)

    # -------------------------------------------------------------- the sheet
    def target(self, p, q, X=None, Y=None, rim=None, fold=True):
        """points (…,3) in mm of petal p at bloom q for flat coords (default: fitting grid), plus the roll angle"""
        if X is None: X, Y, rim = self.X, self.Y, self.rim[p]
        d, M, u, (sx, sy) = rim
        o = float(self.opening(q)[p]); g = lerp(o, sstep(q), .5)
        L = lerp(self.Lb[p], self.Lo[p], g)/.965; W = lerp(self.sb[p], self.so[p], g)/.94
        fx, fy = W/sx, L/sy
        claw = lerp(lerp(.52, .80, sstep(self.t[p], .4, .8)), 1, sstep(Y, 0, .30))
        # ---- slab: rolled rim
        bell = lambda c, s: np.exp(-.5*((u-c)/s)**2)
        sh = self.sh[p]; fr, fl, ft = bell(sh[0], sh[2]), bell(-sh[1], sh[3]), bell(0, .20)
        A = self.rollA[p]; w4 = self.rollW[p]; fade = sstep(1.45-np.abs(u), 0, .55)
        ro = sstep(o, .12, 1.)**.8
        beta = rad(np.clip(A[0]+A[1]*fr+A[2]*fl+A[3]*ft, 0, 175))*fade*ro
        wid = np.maximum(w4[0]+w4[1]*fr+w4[2]*fl+w4[3]*ft, 1.6)
        ell = np.clip(wid-d, 0, wid*1.25); gx, gw = np.polynomial.legendre.leggauss(12); gx = (gx+1)/2; gw = gw/2
        z = ell[..., None]*gx; ang = beta[..., None]*(z/wid[..., None])**1.7
        A1 = (np.cos(ang)*gw).sum(-1)*ell; B1 = (np.sin(ang)*gw).sum(-1)*ell
        roll = beta*(ell/wid)**1.7
        xm = X*sx+M[..., 0]*(ell-A1); ym = Y*sy+M[..., 1]*(ell-A1); zz = -B1
        # ---- waves of the rim, crease, bow
        s = Y/.965; e = np.exp(-np.maximum(d, 0)/lerp(5, 8, self.t[p]))*fade*sstep(o, .1, 1)
        wv = sum(self.wr[p, k]*np.sin(self.wf[p, k]*u*np.pi/1.1+self.wp[p, k]) for k in range(3))
        zz = zz+self.wa[p]*1.6*wv*e
        zz = zz-self.cr[p]*np.exp(-.5*((X-self.cx[p]*s)/self.cs[p])**2)*sstep(s, .35, .95)*sstep(o, .1, .9)
        zz = zz+self.bow[p]*np.sin(np.pi*np.clip(s, 0, 1))*np.sin(3.1*X/.5+self.wp[p, 0])*sstep(o, .2, 1)*.6
        # ---- slightly turned in its own plane
        tw = self.twist[p]*o*sstep(s, .05, .8); xm, ym = xm*np.cos(tw)-(ym-.1*sy)*np.sin(tw), ym+xm*np.sin(tw)
        x = xm*fx*claw; y = ym*fy
        # ---- meridian
        yy = np.linspace(-1, L*1.12, 240); ss = np.clip(yy/(L*.965), 0, 1.1)
        rb_ = np.interp(np.clip(yy*self.Lb[p]/(L*.965), 0, self.Lb[p]*1.05), self.yb, self.br[p]); ab = np.arcsin(np.clip(np.gradient(rb_, yy), -.9, .95))
        ao = rad(PchipInterpolator(self.sk, self.Ao[p])(np.clip(ss, 0, 1)))
        al = lerp(ab, ao, o*lerp(.55*self.out[p], 1, sstep(ss, 0, .15)))                 # the claw keeps its place in the pack, the bend sits above it
        dy = yy[1]-yy[0]; cum = lambda f: np.r_[0, np.cumsum((f[1:]+f[:-1])/2)]*dy
        r = cum(np.sin(al)); zc = cum(np.cos(al)); r += self.rb[p]-np.interp(0, yy, r); zc += self.zb[p]-np.interp(0, yy, zc)
        r = np.maximum(r, .35)
        # sides of a wrapped petal follow the development of a cone
        am = np.interp(L*.62, yy, al); tau_f = sstep(np.degrees(am), 8, 34)
        rm = max(np.interp(L*.7, yy, r), 2.5)
        q2 = np.minimum(x*x, (1.6*rm)**2)/(2*rm)
        y = y+np.clip(np.sin(am)*q2, -7, 7)*(1-tau_f)*sstep(s, .15, .8)-np.minimum(lerp(np.interp(p, [26, 36], [0, .55]), self.dip[p]*sstep(o, 0, .8), sstep(o, 0, .6))*q2, 7)*sstep(s, .15, .8)
        rc = np.interp(y, yy, r); zc_ = np.interp(y, yy, zc); a_ = np.interp(y, yy, al)
        # ---- cross-section: spiral arc, flatter for the outer petals
        F = np.interp(np.clip(s, 0, 1), [0, .5, 1], np.clip(self.fl[p], -.1, .85))*sstep(o, 0, .9)
        k = lerp(np.interp(y*self.Lb[p]/(L*.965), self.yb, self.kb[p]), self.k[p]*1.15, o)[..., None]; sk = np.sqrt(1+k*k)
        G, GW = np.polynomial.legendre.leggauss(16); G = (G+1)/2; GW = GW/2
        den = lambda xx: np.maximum(rc[..., None]*sk+k*xx, .3*rc[..., None])
        # tangent angle psi(x) = atan k + (1-F) * int dx/den = closed form
        kk = np.maximum(k, 1e-4)
        X1 = x[..., None]*G
        psi = lambda xx: (1-F[..., None])*np.log(den(xx)/(rc[..., None]*sk))/kk
        ln = self.lean[p]*o*sstep(s, .1, .9)
        off = -np.arctan(k[..., 0])*(1-tau_f*o)+ln
        ps = psi(X1)+off[..., None]; lat = (np.cos(ps)*GW).sum(-1)*x; nr = (np.sin(ps)*GW).sum(-1)*x
        pe = psi(x[..., None])[..., 0]+off
        tau = a_*tau_f
        ph = self.phi[p]+rad(self.turn[p])*(1-o)
        er = np.array([np.cos(ph), np.sin(ph), 0]); el = np.array([np.sin(ph), -np.cos(ph), 0]); ez = np.array([0, 0, 1.])
        en = -np.cos(tau)[..., None]*er+np.sin(tau)[..., None]*ez; eu = np.cos(tau)[..., None]*ez+np.sin(tau)[..., None]*er
        inw = np.cos(pe)[..., None]*en-np.sin(pe)[..., None]*el
        N = np.cos(a_-tau)[..., None]*inw+np.sin(a_-tau)[..., None]*eu
        Q = rc[..., None]*er+zc_[..., None]*ez+lat[..., None]*el+nr[..., None]*en+(zz*sstep(s, .1, .4))[..., None]*N
        fd = fold*np.interp(p, [34, 37, 38, 39], [0, .6, 1.2, 1.9])*sstep(s, .78, 1.0)*(1-sstep(o, 0, .3))        # bud: the last tips lie over the apex
        Q = Q-(er-.0*ez)*fd[..., None]
        zt = np.clip(Q[..., 2:]/30, 0, 1.4)**1.6; rq = np.linalg.norm(Q[..., :2], axis=-1, keepdims=True)
        c, sn = np.cos(.6), np.sin(.6); u1 = Q[..., :1]*c+Q[..., 1:2]*sn; u2 = -Q[..., :1]*sn+Q[..., 1:2]*c          # the knot in the middle is pinched
        pw = .13*(1-sstep(rq, 1., 8))*np.clip(zt, 0, 1)*sstep(q, .2, 1); u1 = u1*(1+pw); u2 = u2*(1-pw); Q = np.concatenate([u1*c-u2*sn, u1*sn+u2*c, Q[..., 2:]], -1)
        Q = Q+np.array([.7, -1.1, 0])*zt*(1-sstep(rq, 12, 36))*sstep(q, .1, .9)
        return Q, roll
    def frame(self, p, q):
        """mean orientation of the petal, to carry displacements along"""
        o = float(self.opening(q)[p]); am = rad(lerp(-8, self.Ao[p][2:].mean(), o)); ph = self.phi[p]+rad(self.turn[p])*(1-o)
        er = np.array([np.cos(ph), np.sin(ph), 0]); el = np.array([np.sin(ph), -np.cos(ph), 0]); ez = np.array([0, 0, 1.])
        T = np.sin(am)*er+np.cos(am)*ez; return np.stack([el, T, np.cross(el, T)], 1)

# ------------------------------------------------------------------ patches (the real outlines) and spline weights
def half_thickness(X, Y, p, B):
    """mm: 0.17 in the middle, 0.30 at the claw, 0.05 at the rim (last 1.5 mm)"""
    d = np.maximum(edge_distance(B.var[p], X, Y), 0)
    h = lerp(.30, .17, sstep(Y, .02, .22)); e = sstep(d*TILE, 0, 1.5)
    e = np.where(Y < .1, np.maximum(e, sstep(Y, .1, .0)), e)
    return lerp(.05, h, e)
_ED = {}
def edge_distance(k, X, Y):
    """distance (flat units) to the real outline, claw edge excluded"""
    key = (k, X.shape, float(X.sum()))
    if key not in _ED:
        O = ROSE.outline(k, 1400); q = np.c_[X.ravel(), Y.ravel()]
        from scipy.spatial import cKDTree
        _ED[key] = cKDTree(O).query(q)[0].reshape(X.shape)
    return _ED[key]

class Patch:
    def __init__(s, B, nu, nv):
        s.nu, s.nv = nu, nv; n = nu*nv; s.idx = np.zeros((4, n), np.int64)
        s.wu = np.zeros((4, 3, n, 4)); s.iu = np.zeros((4, n), np.int64); s.iv = np.zeros((4, n), np.int64); s.wv = np.zeros((4, 3, n, 4))
        s.flat = []
        for k in range(4):
            G = ROSE.patch_grid(k, nu, nv); s.flat.append(G); a, b = ROSE.to_domain(G[..., 0].ravel(), G[..., 1].ravel())
            for (x, N, w, i) in ((a, NU, s.wu, s.iu), (b, NV, s.wv, s.iv)):
                g = x*(N-3); ii = np.clip(np.floor(g), 0, N-4).astype(int); f = g-ii; i[k] = ii
                w[k, 0] = np.stack([(1-f)**3/6, (3*f**3-6*f*f+4)/6, (-3*f**3+3*f*f+3*f+1)/6, f**3/6], 1)
                w[k, 1] = np.stack([-(1-f)**2/2, (9*f*f-12*f)/6, (-9*f*f+6*f+3)/6, f*f/2], 1)*(N-3)
        s.h = np.stack([half_thickness(s.flat[B.var[p]][..., 0], s.flat[B.var[p]][..., 1], p, B).ravel() for p in range(P)])
        e = np.zeros((nv, nu), bool); e[0] = e[-1] = True; e[:, 0] = e[:, -1] = True; s.edge = e.ravel()
        s.var = B.var

@nb.njit(parallel=True, fastmath=True, cache=True)
def _eval(net, var, iu, iv, wu, wv, Q, N):
    for p in nb.prange(net.shape[0]):
        k = var[p]
        for n in range(iu.shape[1]):
            a, b = iu[k, n], iv[k, n]
            x = np.zeros(3); du = np.zeros(3); dv = np.zeros(3)
            for j in range(4):
                for i in range(4):
                    w0 = wv[k, 0, n, j]*wu[k, 0, n, i]; w1 = wv[k, 0, n, j]*wu[k, 1, n, i]; w2 = wv[k, 1, n, j]*wu[k, 0, n, i]
                    for c in range(3):
                        v = net[p, b+j, a+i, c]; x[c] += w0*v; du[c] += w1*v; dv[c] += w2*v
            nx = du[1]*dv[2]-du[2]*dv[1]; ny = du[2]*dv[0]-du[0]*dv[2]; nz = du[0]*dv[1]-du[1]*dv[0]
            l = 1/(np.sqrt(nx*nx+ny*ny+nz*nz)+1e-12)
            Q[p, n, 0], Q[p, n, 1], Q[p, n, 2] = x[0], x[1], x[2]; N[p, n, 0], N[p, n, 1], N[p, n, 2] = nx*l, ny*l, nz*l
def evalp(net, T):
    n = T.nu*T.nv; Q = np.empty((P, n, 3)); N = np.empty((P, n, 3)); _eval(net, T.var, T.iu, T.iv, T.wu, T.wv, Q, N); return Q, N

@nb.njit(fastmath=True, inline='always')
def _tri(px, py, pz, A, B, C):
    """closest point on triangle -> bary (u,v,w) (Ericson)"""
    abx, aby, abz = B[0]-A[0], B[1]-A[1], B[2]-A[2]; acx, acy, acz = C[0]-A[0], C[1]-A[1], C[2]-A[2]
    apx, apy, apz = px-A[0], py-A[1], pz-A[2]
    d1 = abx*apx+aby*apy+abz*apz; d2 = acx*apx+acy*apy+acz*apz
    if d1 <= 0 and d2 <= 0: return 1., 0., 0.
    bpx, bpy, bpz = px-B[0], py-B[1], pz-B[2]; d3 = abx*bpx+aby*bpy+abz*bpz; d4 = acx*bpx+acy*bpy+acz*bpz
    if d3 >= 0 and d4 <= d3: return 0., 1., 0.
    vc = d1*d4-d3*d2
    if vc <= 0 and d1 >= 0 and d3 <= 0: v = d1/(d1-d3+1e-30); return 1-v, v, 0.
    cpx, cpy, cpz = px-C[0], py-C[1], pz-C[2]; d5 = abx*cpx+aby*cpy+abz*cpz; d6 = acx*cpx+acy*cpy+acz*cpz
    if d6 >= 0 and d5 <= d6: return 0., 0., 1.
    vb = d5*d2-d1*d6
    if vb <= 0 and d2 >= 0 and d6 <= 0: w = d2/(d2-d6+1e-30); return 1-w, 0., w
    va = d3*d6-d5*d4
    if va <= 0 and (d4-d3) >= 0 and (d5-d6) >= 0: w = (d4-d3)/((d4-d3)+(d5-d6)+1e-30); return 0., 1-w, w
    dn = 1/(va+vb+vc+1e-30); return 1-vb*dn-vc*dn, vb*dn, vc*dn

MAXC = 10; MAXN = 18
@nb.njit(fastmath=True, inline='always')
def _dD(pa, pb, ta, tb, ph):
    """layer difference D(b)-D(a) of two sheets that touch: + when b lies outside.  t = azimuth in the bud (turns, own frame), ph = azimuth of the petals"""
    d = ph[pa]-ph[pb]; m = np.rint(tb-ta-d); return (pb-pa)+K*(d+m)
@nb.njit(parallel=True, fastmath=True, cache=True)
def search(Q, th, ph, R):
    """nearest vertex of every other petal (inner and outer side separately) within R -> (M, MAXN) indices, -1 = none"""
    np_, n = Q.shape[0], Q.shape[1]; M = np_*n; V = Q.reshape(M, 3); DD = th.reshape(M)
    lo = np.empty(3); hi = np.empty(3)
    for c in range(3): lo[c] = V[:, c].min()-1e-6; hi[c] = V[:, c].max()+1e-6
    gx = int((hi[0]-lo[0])/R)+1; gy = int((hi[1]-lo[1])/R)+1; gz = int((hi[2]-lo[2])/R)+1
    cell = np.empty(M, np.int64); cnt = np.zeros(gx*gy*gz+1, np.int64)
    for i in range(M):
        cell[i] = (int((V[i, 0]-lo[0])/R)*gy+int((V[i, 1]-lo[1])/R))*gz+int((V[i, 2]-lo[2])/R); cnt[cell[i]+1] += 1
    for i in range(gx*gy*gz): cnt[i+1] += cnt[i]
    pos = cnt.copy(); order = np.empty(M, np.int64)
    for i in range(M): order[pos[cell[i]]] = i; pos[cell[i]] += 1
    SV = np.empty((M, 3), np.float32); SD = np.empty(M, np.float32); SP = np.empty(M, np.int32)
    for i in range(M):
        o = order[i]; SV[i, 0] = V[o, 0]; SV[i, 1] = V[o, 1]; SV[i, 2] = V[o, 2]; SD[i] = DD[o]; SP[i] = o//n
    cand = np.full((M, MAXN), -1, np.int64)
    for a in nb.prange(M):
        pa = a//n; px, py, pz = np.float32(V[a, 0]), np.float32(V[a, 1]), np.float32(V[a, 2]); da = np.float32(DD[a])
        cx, cy, cz = int((V[a, 0]-lo[0])/R), int((V[a, 1]-lo[1])/R), int((V[a, 2]-lo[2])/R)
        bd = np.full(2*np_, np.float32(R*R)); bi = np.full(2*np_, -1, np.int64)
        for x in range(max(cx-1, 0), min(cx+2, gx)):
            for y in range(max(cy-1, 0), min(cy+2, gy)):
                c0 = (x*gy+y)*gz
                for t in range(cnt[c0+max(cz-1, 0)], cnt[c0+min(cz+1, gz-1)+1]):
                    d = (SV[t, 0]-px)**2+(SV[t, 1]-py)**2+(SV[t, 2]-pz)**2
                    if d < R*R:
                        df = _dD(pa, SP[t], da, SD[t], ph)
                        if abs(df) < .05: continue               # the same sheet
                        key = 2*SP[t]+(1 if df > 0 else 0)
                        if d >= bd[key]: continue
                        bd[key] = d; bi[key] = t
        m = 0
        for k in range(2*np_):
            if bi[k] >= 0 and m < MAXN: cand[a, m] = order[bi[k]]; m += 1
    return cand

@nb.njit(parallel=True, fastmath=True, cache=True)
def contacts(cand, Q, N, th, ph, h, roll, edge, nu, nv, clear, dmax, fmax, stat):
    """order-aware contacts from the candidate list (updated in place). Returns corrections F (P,n,3)."""
    np_, n = Q.shape[0], Q.shape[1]; M = np_*n
    V = Q.reshape(M, 3); NN = N.reshape(M, 3); DD = th.reshape(M); H = h.reshape(M); RR = roll.reshape(M)
    cT = np.full((M, MAXC, 3), -1, np.int64); cW = np.zeros((M, MAXC, 3)); cV = np.zeros((M, MAXC, 3)); cS = np.zeros((M, MAXC)); nc = np.zeros(M, np.int64)
    worst = np.zeros(M); who = np.full(M, -1, np.int64)
    for a in nb.prange(M):
        px, py, pz = V[a, 0], V[a, 1], V[a, 2]
        for r in range(MAXN):
            b = cand[a, r]
            if b < 0: break
            s0 = (px-V[b, 0])*NN[b, 0]+(py-V[b, 1])*NN[b, 1]+(pz-V[b, 2])*NN[b, 2]; df = _dD(a//n, b//n, DD[a], DD[b], ph)
            if abs(df) < .05: continue
            sd = 1. if df > 0 else -1.
            if (sd*s0 > H[a]+H[b]+clear+.40 and RR[b] < .5) or sd*s0 < -dmax-.4: continue
            pb = b//n; ib = b-pb*n; jb, kb = ib//nu, ib % nu
            best = 1e9; t0 = t1 = t2 = 0; w0 = w1 = w2 = 0.
            for dj in (-1, 0):
                for dk in (-1, 0):
                    j, k = jb+dj, kb+dk
                    if j < 0 or k < 0 or j >= nv-1 or k >= nu-1: continue
                    q00 = pb*n+j*nu+k; q01 = q00+1; q10 = q00+nu; q11 = q10+1
                    for tt in range(2):
                        if tt == 0: i0, i1, i2 = q00, q01, q11
                        else: i0, i1, i2 = q00, q11, q10
                        u0, u1, u2 = _tri(px, py, pz, V[i0], V[i1], V[i2])
                        ex = u0*V[i0, 0]+u1*V[i1, 0]+u2*V[i2, 0]-px; ey = u0*V[i0, 1]+u1*V[i1, 1]+u2*V[i2, 1]-py; ez = u0*V[i0, 2]+u1*V[i1, 2]+u2*V[i2, 2]-pz
                        e = ex*ex+ey*ey+ez*ez
                        if e < best: best = e; t0, t1, t2 = i0, i1, i2; w0, w1, w2 = u0, u1, u2
            if best > 1e8: continue
            cand[a, r] = t0 if (w0 >= w1 and w0 >= w2) else (t1 if w1 >= w2 else t2)
            nx = w0*NN[t0, 0]+w1*NN[t1, 0]+w2*NN[t2, 0]; ny = w0*NN[t0, 1]+w1*NN[t1, 1]+w2*NN[t2, 1]; nz = w0*NN[t0, 2]+w1*NN[t1, 2]+w2*NN[t2, 2]
            l = 1/(np.sqrt(nx*nx+ny*ny+nz*nz)+1e-12); nx *= l; ny *= l; nz *= l
            sx = px-(w0*V[t0, 0]+w1*V[t1, 0]+w2*V[t2, 0]); sy = py-(w0*V[t0, 1]+w1*V[t1, 1]+w2*V[t2, 1]); sz = pz-(w0*V[t0, 2]+w1*V[t1, 2]+w2*V[t2, 2])
            s = sx*nx+sy*ny+sz*nz; dist = np.sqrt(best)
            side = sd
            bnd = (w0 < 1e-6 or edge[t0-pb*n]) and (w1 < 1e-6 or edge[t1-pb*n]) and (w2 < 1e-6 or edge[t2-pb*n])
            if bnd and dist > 1e-9 and abs(s) < .80*dist: continue
            if side < 0 and w0*RR[t0]+w1*RR[t1]+w2*RR[t2] > .8: continue
            g = H[a]+w0*H[t0]+w1*H[t1]+w2*H[t2]
            sg = side*s; v = g+clear-sg
            if v <= 0 or sg < -dmax: continue
            dt = nx*NN[a, 0]+ny*NN[a, 1]+nz*NN[a, 2]             # facing sheets of the far side of a scroll are no contact
            if dt < .25 and (side < 0 or (RR[a] < .5 and dt < -.2) or sg < -.5): continue
            if g-sg > worst[a]: worst[a] = g-sg; who[a] = pb
            c = nc[a]
            if c < MAXC:
                cT[a, c, 0], cT[a, c, 1], cT[a, c, 2] = t0, t1, t2; cW[a, c, 0], cW[a, c, 1], cW[a, c, 2] = w0, w1, w2
                v = min(v, fmax); cV[a, c, 0], cV[a, c, 1], cV[a, c, 2] = side*nx*v, side*ny*v, side*nz*v; cS[a, c] = side; nc[a] = c+1
    F = np.zeros((M, 3)); W = np.zeros(M)
    for a in range(M):
        for c in range(nc[a]):
            wi, wo = .4, .6                                      # the inner one yields less
            wa, wb = (wi, wo) if cS[a, c] > 0 else (wo, wi)
            for x in range(3): F[a, x] += wa*cV[a, c, x]
            W[a] += 1
            for t in range(3):
                w = cW[a, c, t]
                if w > 1e-6:
                    i = cT[a, c, t]
                    for x in range(3): F[i, x] -= wb*w*cV[a, c, x]
                    W[i] += w
    for a in range(M):
        if W[a] > 1:
            f = 1/W[a]**.8
            for x in range(3): F[a, x] *= f
    stat[0] = worst.max(); stat[1] = (worst > 0.02).sum(); stat[2] = nc.sum()
    return F.reshape(np_, n, 3), worst.reshape(np_, n), who.reshape(np_, n)

@nb.njit(parallel=True, fastmath=True, cache=True)
def _splat(F, var, iu, iv, wu, wv, G):
    for p in nb.prange(F.shape[0]):
        k = var[p]
        for n in range(iu.shape[1]):
            a, b = iu[k, n], iv[k, n]
            for j in range(4):
                for i in range(4):
                    w = wv[k, 0, n, j]*wu[k, 0, n, i]
                    for c in range(3): G[p, b+j, a+i, c] += w*F[p, n, c]

class Solver:
    """keeps x = target + smooth displacement"""
    def __init__(s, B, nu=27, nv=31, lam=.35, wpos=.015, wbase=60.):
        s.B = B; s.T = Patch(B, nu, nv); s.lam, s.wpos = lam, wpos
        s.ref = np.stack([fit_net(B.target(p, 0., fold=False)[0], B.a, B.b, NU, NV) for p in range(P)])
        s.M = []; s.R = []
        D2 = lambda n: np.diff(np.eye(n), 2, axis=0)
        n = nu*nv
        for k in range(4):
            A = np.zeros((n, NV*NU)); r = np.arange(n)
            for j in range(4):
                for i in range(4): A[r, (s.T.iv[k]+j)*NU+s.T.iu[k]+i] += s.T.wv[k, 0, :, j]*s.T.wu[k, 0, :, i]
            Iu, Iv = np.eye(NU), np.eye(NV)
            Rg = np.kron(D2(NV).T@D2(NV), Iu)+np.kron(Iv, D2(NU).T@D2(NU))+2*np.kron(np.diff(Iv, axis=0).T@np.diff(Iv, axis=0), np.diff(Iu, axis=0).T@np.diff(Iu, axis=0))
            base = np.zeros((NV, NU)); base[:3] = [[1], [1], [.6]]
            s.R.append(Rg); s.AtA = A.T@A
            s.M.append(np.linalg.inv(s.AtA+lam*Rg*n/(NV*NU)+np.diag(wbase*base.ravel()+1e-3)))
        s.d = np.zeros((P, NV, NU, 3)); s.fr = [B.frame(p, 0.) for p in range(P)]
        s.ph = -B.phi/(2*np.pi); s.th = s.azimuth(s.T)
    def azimuth(s, T):
        """azimuth of every patch vertex in the bud, in turns, relative to its petal"""
        Q, N = evalp(s.ref, T); D = np.empty(Q.shape[:2])
        for p in range(P):
            th = np.arctan2(Q[p, :, 1], Q[p, :, 0])-(s.B.phi[p]+rad(s.B.turn[p])); th = np.unwrap(th.reshape(T.nv, T.nu), axis=1)
            c = T.nu//2; mid = np.unwrap(th[:, c]); mid = mid-2*np.pi*np.round(mid[T.nv//3]/(2*np.pi))
            D[p] = -(th+(mid-th[:, c])[:, None]).ravel()/(2*np.pi)
        return D
    def set_target(s, q):
        B = s.B; out = [B.target(p, q) for p in range(P)]
        s.net0 = np.stack([fit_net(o[0], B.a, B.b, NU, NV) for o in out])
        s.roll = np.stack([_sample(o[1], B, s.T, p) for p, o in enumerate(out)])
        for p in range(P):
            F = B.frame(p, q); s.d[p] = s.d[p]@(F@s.fr[p].T).T; s.fr[p] = F
    def iterate(s, n, clear, gain=1.25, R=1.8, dmax=1.7, fmax=.6, tol=None, every=5):
        st = np.zeros(3)
        for it in range(n):
            Q, N = evalp(s.net0+s.d, s.T)
            if it % every == 0: cand = search(Q, s.th, s.ph, R)
            F, s.w, s.who = contacts(cand, Q, N, s.th, s.ph, s.T.h, s.roll, s.T.edge, s.T.nu, s.T.nv, clear, dmax, fmax, st)
            G = np.zeros_like(s.d); _splat(F, s.T.var, s.T.iu, s.T.iv, s.T.wu, s.T.wv, G)
            for p in range(P):
                k = s.T.var[p]; dp = s.d[p].reshape(-1, 3)
                g = gain*G[p].reshape(-1, 3)-s.wpos*(s.AtA@dp)-s.wpos*4*s.lam*(s.R[k]@dp)
                s.d[p] += (s.M[k]@g).reshape(NV, NU, 3)
            if tol is not None and st[0] < tol: break
        return st

def pairs(s, lim=.15):
    """worst petal pairs as text: inner-outer:depth(vertices)"""
    d = {}
    for p, n in np.argwhere(s.w > lim): k = tuple(sorted((int(p), int(s.who[p, n])))); a = d.get(k, (0, 0)); d[k] = (max(a[0], s.w[p, n]), a[1]+1)
    return ' '.join(f'{k[0]}-{k[1]}:{v[0]:.2f}({v[1]})' for k, v in sorted(d.items(), key=lambda x: -x[1][0])[:9])

def _sample(f, B, T, p):
    from scipy.interpolate import RegularGridInterpolator
    G = T.flat[B.var[p]]; a, b = ROSE.to_domain(G[..., 0].ravel(), G[..., 1].ravel())
    return RegularGridInterpolator((B.b, B.a), f)(np.c_[b, a])

def catmull(q):
    """weights (S,) of the states at bloom q, clamped ends"""
    x = np.clip(q, 0, 1)*(S-1); i = min(int(x), S-2); f = x-i; w = np.zeros(S)
    for j, c in enumerate((-.5*f**3+f*f-.5*f, 1.5*f**3-2.5*f*f+1, -1.5*f**3+2*f*f+.5*f, .5*f**3-.5*f*f)): w[np.clip(i-1+j, 0, S-1)] += c
    return w

def solid_faces(nu, nv):
    g = np.arange(nu*nv).reshape(nv, nu); m = nu*nv; a, b, c, d = [x.ravel() for x in (g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1])]
    f = [np.c_[a, b, c], np.c_[a, c, d], np.c_[a, c, b]+m, np.c_[a, d, c]+m]
    r = np.r_[g[0], g[1:, -1], g[-1, -2::-1], g[-2:0:-1, 0]]; q = np.roll(r, -1); f += [np.c_[r, r+m, q+m], np.c_[r, q+m, q]]
    return np.concatenate(f)

def polish(B, s, net, rounds=45, nq=41, nu=33, nv=37, lam=.12, clear=.075, log=print):
    """moves the control points of the six states until the interpolated path between them is free of contacts too"""
    t0 = time.time(); T = Patch(B, nu, nv); qs = np.linspace(0, 1, nq); W = np.stack([catmull(q) for q in qs]); th = s.azimuth(T)
    roll = [np.stack([_sample(B.target(p, q)[1], B, T, p) for p in range(P)]) for q in qs]
    n = nu*nv; M = []
    for k in range(4):
        A = np.zeros((n, NV*NU)); r = np.arange(n)
        for j in range(4):
            for i in range(4): A[r, (T.iv[k]+j)*NU+T.iu[k]+i] += T.wv[k, 0, :, j]*T.wu[k, 0, :, i]
        M.append(np.linalg.inv(A.T@A+lam*s.R[k]*n/(NV*NU)+1e-3*n/(NV*NU)*np.eye(NV*NU)))
    c = net.copy(); vel = np.zeros_like(c); act = np.ones(nq, bool); st = np.zeros(3); worst = np.zeros(nq); cand = [None]*nq
    for it in range(rounds):
        G = np.zeros_like(c); full = it % 6 == 0 or it >= rounds-2
        for a, q in enumerate(qs):
            if not (full or act[a]): continue
            Q, N = evalp(np.tensordot(W[a], c, 1), T)
            if cand[a] is None or it % 6 == 0: cand[a] = search(Q, th, s.ph, 1.7)
            F, w, who = contacts(cand[a], Q, N, th, s.ph, T.h, roll[a], T.edge, nu, nv, clear, 1.2, .5, st)
            worst[a] = st[0]; act[a] = st[0] > -.02 and st[2] > 0
            g = np.zeros((P, NV, NU, 3)); _splat(F, T.var, T.iu, T.iv, T.wu, T.wv, g)
            for k in np.nonzero(np.abs(W[a]) > .02)[0]: G[k] += W[a, k]*g
        G /= (W**2).sum(0)[:, None, None, None, None]**.75
        for k in range(S):
            for p in range(P): vel[k, p] = .35*vel[k, p]+1.25*(M[T.var[p]]@G[k, p].reshape(-1, 3)).reshape(NV, NU, 3)
        c += vel
        if it % 10 == 0 or it == rounds-1: log(f'polish {it}: worst {worst.max():.3f} mm at q={qs[worst.argmax()]:.2f}, per state '+' '.join(f'{x:.2f}' for x in worst[::4])+f'  moved {np.abs(c-net).max():.2f}  ({time.time()-t0:.0f}s)')
    return c

def verify(B, s, net, nq=21, nu=45, nv=51, log=print):
    """triangle intersection of all petal pairs, thickness included, along the Catmull-Rom path;
    depth = overlap of the two solid sheets measured by the ordered contact test (visible = above z 6 mm)"""
    import bpy
    from mathutils.bvhtree import BVHTree
    T = Patch(B, nu, nv); F = solid_faces(nu, nv); Fl = F.tolist(); rows = []; th = s.azimuth(T); st = np.zeros(3)
    for q in np.linspace(0, 1, nq):
        Q, N = evalp(np.tensordot(catmull(q), net, 1), T); H = T.h[..., None]; V = np.concatenate([Q+N*H, Q-N*H], 1)
        roll = np.stack([_sample(B.target(p, q)[1], B, T, p) for p in range(P)])
        _, w, who = contacts(search(Q, th, s.ph, 1.7), Q, N, th, s.ph, T.h, roll, T.edge, nu, nv, 0., 1.7, .5, st)
        lo, hi = V.min(1), V.max(1); trees = [BVHTree.FromPolygons(V[p].tolist(), Fl, epsilon=0.) for p in range(P)]; bad = []
        for i in range(P):
            for j in range(i+1, P):
                if (lo[i] > hi[j]).any() or (lo[j] > hi[i]).any(): continue
                o = trees[i].overlap(trees[j])
                if o: t = np.array(o)[:, 0]; c = V[i][F[t]].mean(1); bad.append((i, j, len(o), c[:, 2].max(), max(np.max(w[i], where=who[i] == j, initial=0), np.max(w[j], where=who[j] == i, initial=0))))
        vis = [b for b in bad if b[3] > 6]; dep = max([b[4] for b in bad], default=0); dv = max([b[4] for b in vis], default=0)
        rows.append((q, len(bad), dep, len(vis), dv, w.max()))
        log(f'q={q:.2f}  pairs {len(bad):3d} depth {dep:.3f} | above the claws {len(vis):3d} depth {dv:.3f} | contact test {w.max():.3f}   '+' '.join(f'{b[0]}-{b[1]}({b[2]}, z{b[3]:.0f}, {b[4]:.2f})' for b in sorted(bad, key=lambda b: -b[4])[:6]))
    return rows

def build(fast=False, seed=7, log=lambda *a: print(*a, flush=True)):
    t0 = time.time(); B = Bloom(seed); s = Solver(B); n = 40
    s.set_target(0.); st = s.iterate(260, .09); log(pairs(s))
    log(f'bud: penetration {st[0]:.3f} mm, {int(st[1])} vertices  ({time.time()-t0:.0f}s)')
    keep = {0: s.net0+s.d}
    for k in range(1, n+1):
        q = k/n; s.set_target(q); st = s.iterate(8, lerp(.09, .15, q))
        if k % (n//(S-1)) == 0:
            st = s.iterate(30, lerp(.09, .15, q)); keep[k//(n//(S-1))] = s.net0+s.d
            log(f'q={q:.2f} penetration {st[0]:.3f} mm, {int(st[1])} vertices, moved max {np.abs(s.d).max():.2f}  ({time.time()-t0:.0f}s)  {pairs(s)}')
    net = np.stack([keep[k] for k in range(S)])
    if not fast: net = polish(B, s, net, log=log)
    return B, s, net

def save(B, net, path=BUILD+'rose_bloom_1.npz'):
    R = np.random.default_rng(3); t = B.t
    age = np.clip(t**1.2+R.normal(0, .03, P), 0, 1).astype(np.float32)
    tone = 1+R.normal(0, 1, (P, 1))*.018+R.normal(0, .008, (P, 3))
    np.savez(path, net=(net*1e-3).astype(np.float32), variant=B.var, age=age, tone=tone.astype(np.float32))

def strain(B, net, nu=45, nv=51):
    """area of the petal cells against the flat petal (own scale of each petal and state taken out), claws left out"""
    T = Patch(B, nu, nv); out = []
    ar = lambda G: .5*np.linalg.norm(np.cross(G[1:, 1:]-G[:-1, :-1], G[1:, :-1]-G[:-1, 1:]), axis=-1)
    for k in range(S):
        Q, _ = evalp(net[k], T); r = []
        for p in range(P):
            G = T.flat[B.var[p]]; a = ar(Q[p].reshape(nv, nu, 3))/ar(np.concatenate([G, G[..., :1]*0], -1)); m = G[1:, 1:, 1] > .3; a = a[m]/np.median(a[m]); r.append(a)
        r = np.concatenate(r); out.append((np.percentile(r, 1), np.percentile(r, 99), (np.abs(r-1) > .25).mean()*100))
    return out

def write_blend(B, net, path=BUILD+'rose_bloom_1.blend', nu=57, nv=65):
    """one object per petal, real thickness, shape keys state0..5; frames 0..100 = bloom q 0..1 (Catmull-Rom weights keyed)"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); T = Patch(B, nu, nv); F = solid_faces(nu, nv); sc = bpy.context.scene; sc.frame_start, sc.frame_end = 0, 100
    m = bpy.data.materials.new('petal'); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (.86, .62, .60, 1); bs.inputs['Roughness'].default_value = .5
    V = []
    for k in range(S): Q, N = evalp(net[k], T); H = T.h[..., None]; V.append(np.concatenate([Q+N*H, Q-N*H], 1)*1e-3)
    root = bpy.data.objects.new('rose_bloom_1', None); sc.collection.objects.link(root)
    for p in range(P):
        me = bpy.data.meshes.new(f'petal_{p:02d}'); me.from_pydata(V[0][p].tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.materials.append(m)
        uv = me.uv_layers.new(name='tile'); G = T.flat[B.var[p]].reshape(-1, 2); i = F.ravel() % (nu*nv); uv.data.foreach_set('uv', np.c_[G[i, 0]+.5, G[i, 1]].astype(np.float32).ravel())
        o = bpy.data.objects.new(me.name, me); o.parent = root; o['variant'] = int(B.var[p]); sc.collection.objects.link(o); o.shape_key_add(name='state0')
        for k in range(1, S):
            key = o.shape_key_add(name=f'state{k}'); key.data.foreach_set('co', V[k][p].astype(np.float32).ravel()); key.slider_min = -1
            for fr in range(0, 101, 4): key.value = float(catmull(fr/100)[k]); key.keyframe_insert('value', frame=fr)
    sc.frame_set(100); bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)

if __name__ == '__main__':
    log = lambda *a: print(*a, flush=True); fast = '--fast' in sys.argv
    if '--blend' in sys.argv and os.path.exists(BUILD+'rose_bloom_1.npz') and '--only' in sys.argv:
        B = Bloom(); write_blend(B, np.load(BUILD+'rose_bloom_1.npz')['net'].astype(float)*1e3); sys.exit()
    B, s, net = build(fast)
    save(B, net, BUILD+('rose_bloom_wip.npz' if fast or '--wip' in sys.argv else 'rose_bloom_1.npz'))
    if not fast:
        verify(B, s, net)
        for k, r in enumerate(strain(B, net)): log(f'state {k}: cell area against flat, 1st..99th percentile {r[0]:.2f}..{r[1]:.2f}, outside +-25 %: {r[2]:.1f} % of cells')
        if '--blend' in sys.argv: write_blend(B, net)
