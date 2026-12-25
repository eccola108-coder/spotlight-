"""The children: a girl in a coat with fur and a boy in a quilted jacket, big heads, knitted hats, mittens; soft toys like the cat.
python kids.py <out.npz>. Axes: x right (as we see the child), y up, z towards the viewer; metres; origin on the ground between the feet.
A surface has no colour of its own, only the number of a colour (SLOT): the page dresses every child from its own palette.
Bones: 0 hips, 1 chest, then per side (left as we see it, right) 2-4 / 5-7 upper arm, forearm, hand, 8-10 / 11-13 thigh, shin, foot, 14 head."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
SLOT = dict(skin=0, hair=1, coat=2, trim=3, legs=4, boots=5, mitt=6, hat=7, cuff=8, scarf=9, dark=10, gold=11, white=12, extra=13)
FINE = 1.55                                                            # size of the triangles
FELT, KNIT, SKIN, LEATHER, HAIR, ZIG, BANDS, SNOW = range(8)           # kind of surface; ZIG and BANDS are knitted patterns, painted by the page
# joints, the same numbers as in src/kid.js
SH, EL, WR = (.142, .628, .0), (.275, .566, .0), (.401, .507, .0)
HP, KN, AN = (.080, .385, 0), (.086, .235, .008), (.086, .085, 0)
NECK = (0, .70, 0)
smax = lambda a, b, k: -su_(-a, -b, k)
sym = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
ARM = (V(*WR)-V(*SH))/np.linalg.norm(V(*WR)-V(*SH))

# ---------- shapes ----------
def head(p, ears=True):
    m = sym(p); d = ell(p, (0, .958, 0), (.262, .243, .242)); d = su_(d, ell(m, (.125, .868, .095), (.128, .105, .125)), .09); d = su_(d, ell(p, (0, .795, .115), (.10, .062, .09)), .07)
    d = -su_(-d, ell(m, (.100, .955, .262), (.062, .076, .032)), .03)                                    # shallow eye sockets
    d = su_(d, ell(p, (0, .893, .247), (.028, .024, .028)), .022)                                        # nose
    if not ears: return d
    ear = np.maximum(ell(m, (.264, .915, -.012), (.032, .052, .036)), -ell(m, (.292, .915, .006), (.018, .032, .02))); return su_(d, ear, .018)
def onhead(x, y, k=1.05): return (x, y, .242*k*np.sqrt(max(.02, 1-(x/(.262*k))**2-((y-.958)/(.243*k))**2)))
def fringe(L, r=.03): return lambda p: blend([cap(p, onhead(*a, 1.0), onhead(*b), r*ra, r*.38) for a, b, ra in L], .022)
def hair_boy(p):
    shell = np.maximum(ell(p, (0, .965, -.008), (.281, .262, .262)), -ell(p, (0, .86, .27), (.226, .235, .268))); shell = np.maximum(shell, .80-p[..., 1]); m = sym(p)
    side = cap(m, (.262, .985, .075), (.256, .885, .085), .032, .012); f = fringe([((x, 1.085), (x*1.10+.030, 1.030-.010*abs(k-2)), 1.3) for k, x in enumerate((-.160, -.095, -.02, .055, .125))])(p); return blend([shell, side, f], .02)
def hair_girl(p):
    m = sym(p); shell = np.maximum(ell(p, (0, .955, -.012), (.288, .272, .268)), -ell(p, (0, .868, .27), (.212, .222, .262))); shell = np.maximum(shell, .775-p[..., 1])
    lock = blend([cap(m, (.215, 1.045, .15), (.262, .93, .10), .036, .034), cap(m, (.262, .93, .10), (.246, .835, .085), .034, .022)], .02)
    f = np.minimum(fringe([((-.02, 1.10), (-.125, 1.040), 1.35), ((-.05, 1.10), (-.186, 1.020), 1.3)], .034)(p), fringe([((.0, 1.10), (.110, 1.045), 1.35), ((.05, 1.10), (.188, 1.022), 1.3), ((.0, 1.10), (.040, 1.060), 1.2)], .034)(p)); return blend([shell, lock, f], .02)
BR = curve([(.238, .845, .045), (.262, .765, .085), (.246, .665, .128), (.225, .575, .150)], 36)            # line of a braid
def braid(p):
    m = sym(p); d = 9*np.ones(p.shape[:-1])
    for i in range(7): c = BR[int(i/6.6*(len(BR)-1))]; r = .044-.0021*i; d = su_(d, ell(m, tuple(c+V(.011*(-1)**i, 0, .006)), (r*.92, r*.84, r*.86)), .008)
    return d
def tuft(p): m = sym(p); e = BR[-1]; return blend([cap(m, e+V(0, -.012, .002), e+V(dx, -.075, .012+dz), .021, .008) for dx, dz in ((-.012, 0), (.010, .008), (0, -.008))], .012)

def sleeve(p, r, quilt=0):
    m = sym(p); s = V(*SH); t = np.clip(((m-s)@ARM), 0, .29); d = su_(cap(m, SH, EL, r, r*.96), cap(m, EL, WR, r*.96, r*.9), .02); d = smax(d, (m-V(*WR))@ARM-.004, .014)
    return d+(quilt*np.exp(-(np.sin(np.pi*(t-.03)/.058)/.36)**2) if quilt else 0)
def coat_boy(p):
    y = p[..., 1]; d = blend([ell(p, (0, .585, .0), (.166, .125, .138)), ell(p, (0, .455, .004), (.186, .135, .158))], .09); d = smax(d, .352-y, .03); d = d+.0125*np.exp(-(np.sin(np.pi*(y-.352)/.062)/.36)**2)*ss(.70, .62, y)
    d = su_(d, sleeve(p, .069, .0105), .028); r = np.sqrt((p[..., 0]/1.06)**2+(p[..., 2])**2); col = np.maximum(np.abs(r-.108)-.018, np.abs(y-.705)-.032); d = su_(d, col, .02); return np.maximum(d, -(np.maximum(np.abs(p[..., 0])-.0032, -p[..., 2])))      # zip
def skirt(y): return .128+.108*ss(.665, .30, y)+.012*ss(.40, .30, y)
def coat_girl(p):
    y = p[..., 1]; a = np.arctan2(p[..., 0], p[..., 2]); r = np.sqrt(p[..., 0]**2+(p[..., 2]/.88)**2); d = (r-skirt(y)-.0065*np.cos(a*9)*ss(.47, .32, y))*.90; d = smax(d, y-.665, .05); d = smax(d, .298-y, .018); d = -su_(-d, -(np.maximum(np.abs(y-.505)-.0, 0)+.0), 1e-4) if False else d
    d = d+.010*np.exp(-((y-.500)/.012)**2); return su_(d, sleeve(p, .062), .028)
def legs(p):
    m = sym(p); d = blend([ell(p, (0, .405, 0), (.148, .085, .118)), cap(m, HP, KN, .080, .068), cap(m, KN, (.086, .125, .002), .068, .068)], .03); return d+.0035*np.sin(p[..., 1]*95+p[..., 2]*22)*ss(.30, .20, p[..., 1])
def tights(p): m = sym(p); return blend([ell(p, (0, .405, 0), (.135, .08, .108)), cap(m, HP, KN, .068, .053), cap(m, KN, (.086, .13, .002), .052, .046)], .03)
def boots(p, r=.060): m = sym(p); d = blend([cap(m, (.086, .172, -.002), (.086, .07, -.004), r, r*.98), ell(m, (.087, .048, .046), (.0605, .052, .108)), ell(m, (.087, .04, -.02), (.056, .046, .066))], .035); d = smax(d, p[..., 1]-.186, .012); return smax(d, .012-p[..., 1], .008)
def soles(p): m = sym(p); d = np.minimum(ell(m*V(1, 0, 1), (.087, 0, .046), (.068, 1, .114)), ell(m*V(1, 0, 1), (.087, 0, -.022), (.061, 1, .072))); return smax(d, np.abs(p[..., 1]-.0125)-.0125, .008)
def mitts(p):
    m = sym(p); w = V(*WR); a = ARM; b = np.cross(V(0, 0, 1), a); q = np.stack([(m-w)@a, (m-w)@b, m[..., 2]], -1)
    d = blend([ell(q, (.054, 0, .0), (.058, .034, .046)), cap(q, (-.004, 0, 0), (.02, 0, 0), .036, .036), cap(q, (.034, .004, .026), (.062, .004, .062), .021, .017)], .018); return d

# ---------- which bones carry a point ----------
def rigid(v, k): i = np.zeros((len(v), 4), int); w = np.zeros((len(v), 4)); i[:, 0] = k; w[:, 0] = 1; return i, w
def side(v, a, b): return np.where(v[:, 0] < 0, a, b)
def w_belt(v): W = np.zeros((len(v), 15)); c = ss(.44, .58, v[:, 1]); W[:, 0] = 1-c; W[:, 1] = c; return four(W+1e-9)
def four(W): i = np.argsort(-W, 1)[:, :4]; q = np.take_along_axis(W, i, 1); return i, q/q.sum(1, keepdims=True)
def w_coat(v, girl):
    m = np.abs(v[:, 0]); y = v[:, 1]; W = np.zeros((len(v), 15)); q = np.stack([m, y, v[:, 2]], 1); t = (q-V(*SH))@ARM; off = np.linalg.norm(q-V(*SH)-np.clip(t, -.2, .4)[:, None]*ARM, axis=1)
    arm = ss(-.030, .060, t)*ss(.105, .082, off)*ss(.10, .165, m)*np.maximum(ss(.455, .505, y), ss(.20, .26, m)); el = ss(-.045, .045, (q-V(*EL))@ARM); c = ss(.44, .58, y); body = 1-arm
    W[:, 1] = body*c; W[:, 0] = body*(1-c); L = v[:, 0] < 0
    for s, k in ((L, 2), (~L, 5)): W[s, k] = (arm*(1-el))[s]; W[s, k+1] = (arm*el)[s]
    if girl:                                                                                            # the skirt gives way to the knees
        g = ss(.42, .29, y)*.62*ss(.02, .10, m)
        for s, k in ((L, 8), (~L, 11)): W[s, k] = (body*g)[s]
        W[:, 0] *= 1-g*(1-0*y)
    return four(W+1e-9)
def w_legs(v):
    y = v[:, 1]; W = np.zeros((len(v), 15)); L = v[:, 0] < 0; hip = ss(.33, .425, y); kn = ss(.275, .195, y); mid = ss(.045, .0, np.abs(v[:, 0]))*.5*ss(.30, .36, y)
    W[:, 0] = np.maximum(hip, mid)
    for s, k in ((L, 8), (~L, 11)): W[s, k] = ((1-W[:, 0])*(1-kn))[s]; W[s, k+1] = ((1-W[:, 0])*kn)[s]
    return four(W+1e-9)
def w_boot(v): W = np.zeros((len(v), 15)); L = v[:, 0] < 0; t = ss(.09, .15, v[:, 1]); [W.__setitem__((s, k), t[s]) or W.__setitem__((s, k+1), (1-t)[s]) for s, k in ((L, 9), (~L, 12))]; return four(W+1e-9)
def w_hand(v): W = np.zeros((len(v), 15)); L = v[:, 0] < 0; t = ss(-.03, .012, (sym(v)-V(*WR))@ARM); [W.__setitem__((s, k), (1-t)[s]) or W.__setitem__((s, k+1), t[s]) for s, k in ((L, 3), (~L, 6))]; return four(W+1e-9)

# ---------- collecting ----------
class Kid:
    def __init__(s, f): s.P = []; s.scene = f
    def add(s, v, n, f, slot, kind, sk, uv=None, shade=1.0, mix=0.0, ln=0.0, a=None):
        N = len(v); full = lambda x: np.broadcast_to(np.asarray(x, 'f4'), (N,)).copy(); a = ao(v, n, s.scene, 1.25) if a is None else a
        s.P.append(dict(v=v.astype('f4'), n=n.astype('f4'), f=np.array(f, 'i4'), slot=full(SLOT[slot]), shade=full(shade), kind=full(kind), a=full(a), ln=full(ln), mix=full(mix), uv=np.zeros((N, 2), 'f4') if uv is None else uv.astype('f4'), si=sk[0].astype('u1'), sw=sk[1].astype('f4')))
    def sdf(s, fn, lo, hi, h, slot, kind, sk, shade=None, mix=None, ln=0.0): v, n, f = grid(fn, lo, hi, h*FINE); s.add(v, n, f, slot, kind, sk(v), None, 1 if shade is None else shade(v, n), 0 if mix is None else mix(v, n), ln if not callable(ln) else ln(v)); return v
    def tube(s, P, r, slot, kind, sk, m=10, **k): e = {q: k.pop(q) for q in ('shade', 'mix', 'ln') if q in k}; M = Mesh(); M.tube(P, r, (1, 1, 1), m, **k); v, n, f, _, uv = M.all(); s.add(v, n, f, slot, kind, sk(v), uv, **e)
    def ball(s, c, r, slot, kind, sk, m=8, **e): M = Mesh(); M.ball(c, r, (1, 1, 1), m); v, n, f, _, uv = M.all(); s.add(v, n, f, slot, kind, sk(v), uv*0, **e)
    def done(s, name): o = 0; F = []; [F.append(p['f']+(o := o+(len(q['v']) if q else 0))) for p, q in zip(s.P, [None]+s.P)]; r = {k: np.concatenate([p[k] for p in s.P]) for k in s.P[0] if k != 'f'}; r['f'] = np.vstack(F); parts[name] = r; print(name, len(r['v']), 'points', len(r['f']), 'triangles')
parts = {}
on = lambda k: (lambda v: rigid(v, k)); hd = on(14)
def ring(y, rx, rz, z0=0, n=48, tilt=0, wob=0): a = np.linspace(0, 2*np.pi, n, endpoint=False); return np.stack([rx*np.sin(a), y+tilt*np.cos(a)+wob*np.sin(3*a), z0+rz*np.cos(a)], -1)
def around(c, d, r, n=18):                                                                                  # ring around a direction
    d = V(*d)/np.linalg.norm(d); u = np.cross(d, V(0, 0, 1) if abs(d[2]) < .9 else V(1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); a = np.linspace(0, 2*np.pi, n, endpoint=False)[:, None]; return V(*c)+r*(u*np.cos(a)+w*np.sin(a))

TILT = np.radians(-10); TC = V(0, 1.0, 0)
def turn(v, a=TILT, c=TC): q = v-c; return np.stack([q[..., 0], q[..., 1]*np.cos(a)-q[..., 2]*np.sin(a), q[..., 1]*np.sin(a)+q[..., 2]*np.cos(a)], -1)+c
def revolve(prof, n, rib):
    """knitted surface: prof(t) -> radius x, radius z, height; rib(a, t) -> relief"""
    T = np.linspace(0, 1, prof[1]); A = np.linspace(0, 2*np.pi, n+1); P = np.zeros((len(T), n+1, 3))
    for i, t in enumerate(T): rx, rz, y = prof[0](t); k = rib(A, t); P[i] = np.stack([(rx+k*min(1, rx/.05))*np.sin(A), np.full(n+1, y)+0*k, (rz+k*min(1, rz/.05))*np.cos(A)], -1)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]); uv = np.stack(np.broadcast_arrays((A/(2*np.pi)*13/8)[None], L[:, None]), -1); gu = np.gradient(P, axis=0); gv = np.zeros_like(P); gv[:, 1:-1] = P[:, 2:]-P[:, :-2]; gv[:, 0] = gv[:, -1] = P[:, 1]-P[:, -2]; N = np.cross(gu, gv); q = np.linalg.norm(N, axis=2, keepdims=True); N = np.where(q > 1e-9, N/np.maximum(q, 1e-12), V(0, 1, 0)); out = (N*(P-V(0, 1.0, 0))).sum(2).mean(); N = N if out > 0 else -N; f = []; m = n+1
    for i in range(len(T)-1):
        for j in range(n): a, b, c, d = i*m+j, i*m+j+1, (i+1)*m+j+1, (i+1)*m+j; f += [(a, b, c), (a, c, d)]
    v = P.reshape(-1, 3); N = N.reshape(-1, 3); f = np.array(f); k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*N[f[:, 0]]).sum(1) < 0; f[fl] = f[fl][:, ::-1]; f = f[np.linalg.norm(k, axis=1) > 1e-10]; return v, N, f, uv.reshape(-1, 2), np.repeat(T, m)
def hat(K, band):
    def dome(t): a = t*np.pi/2; c = np.cos(a)**.82 if t < 1 else 0; return .286*c, .270*c, 1.03+.262*np.sin(a)
    v, n, f, uv, t = revolve((dome, 24), 78, lambda A, t: .0042*np.abs(np.cos(A*13))**.7*(1-t)**.4-.002); v = turn(v); n = turn(n, c=V(0, 0, 0)); K.add(v, n, f, 'hat', band, hd(v), uv)
    def cuff(t): a = 2*np.pi*t; return .291+.020*np.cos(a), .275+.020*np.cos(a), 1.045+.045*np.sin(a)
    v, n, f, uv, t = revolve((cuff, 15), 132, lambda A, t: .0036*np.cos(A*44)*max(0, np.cos(2*np.pi*t)+.3)); q = np.stack([v[:, 0]/.291, (v[:, 1]-1.045)/.9, v[:, 2]/.275], 1); r = np.linalg.norm(q[:, [0, 2]], axis=1); ok = (n*np.stack([q[:, 0]*(r-1), v[:, 1]-1.045, q[:, 2]*(r-1)], 1)).sum(1).mean(); n = n if ok > 0 else -n
    k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*n[f[:, 0]]).sum(1) < 0; f[fl] = f[fl][:, ::-1]; v = turn(v); n = turn(n, c=V(0, 0, 0)); K.add(v, n, f, 'cuff', KNIT, hd(v), uv)
POM = turn(V(0, 1.335, 0)[None])[0]
def scarf(K, tails=True):
    ch = on(1); a = np.linspace(0, 2*np.pi, 56, endpoint=False)
    for y, dr, r in ((.705, .0, .042), (.742, -.004, .037)): K.tube(np.stack([(.140+dr)*np.sin(a), y+.010*np.sin(a*3+y*90)-.012*np.cos(a), .006+(.132+dr)*np.cos(a)], -1), r, 'scarf', KNIT, ch, 14, closed=True, mix=0)
    K.ball((.062, .690, .152), (.046, .042, .036), 'scarf', KNIT, ch, 12)
    if tails:
        for P in ([(.066, .68, .165), (.082, .62, .186), (.092, .55, .190), (.096, .478, .190)], [(.05, .68, .165), (.040, .625, .190), (.034, .575, .194), (.030, .525, .192)]):
            C = curve(P, 36); M = Mesh(); M.tube(C, .045, (1, 1, 1), 12, flat=.30, up=V(0, 0, 1)); v, n, f, _, uv = M.all(); y = (v[:, 1]-P[-1][1])/(P[0][1]-P[-1][1]); K.add(v, n, f, 'scarf', KNIT, ch(v), uv, mix=np.maximum(np.clip(1.5-np.abs(y-.17)/.06, 0, 1), np.clip(1.5-np.abs(y-.40)/.06, 0, 1)), ln=np.clip(1-y, 0, 1))
            for x in np.linspace(-.036, .036, 6): e = V(*P[-1]); K.tube([e+V(x, .004, 0), e+V(x*1.06, -.018, .003), e+V(x*1.12, -.036, .001)], .0075, 'scarf', FELT, ch, 6, mix=1.0, ln=1.0)
def common(K, hair, girl):
    blush = lambda v, n: np.clip(np.exp(-(((np.abs(v[:, 0])-.168)/.050)**2+((v[:, 1]-.868)/.036)**2))*(v[:, 2] > .05)+.55*np.exp(-((v[:, 0]/.024)**2+((v[:, 1]-.893)/.022)**2+((v[:, 2]-.272)/.02)**2))+.5*np.exp(-((np.abs(v[:, 0])-.29)/.02)**2), 0, 1)
    K.sdf(lambda p: head(p, not girl), (-.32, .69, -.28), (.32, 1.23, .30), .0135, 'skin', SKIN, hd, mix=blush); K.sdf(hair, (-.33, .74, -.31), (.33, 1.26, .31), .0125, 'hair', HAIR, hd, shade=lambda v, n: .94+.10*np.sin(v[:, 1]*60+v[:, 0]*40)*np.cos(v[:, 0]*70))
    if girl:
        ln = lambda v: np.clip((.84-v[:, 1])/.30, 0, 1); K.sdf(braid, (-.33, .53, -.02), (.33, .91, .22), .0095, 'hair', HAIR, hd, ln=ln); K.sdf(tuft, (-.28, .47, .09), (.28, .60, .22), .008, 'hair', HAIR, hd, ln=ln)
        for s in (-1, 1): e = BR[-1]*V(s, 1, 1); M = Mesh(); M.tube(around(e+V(0, .002, 0), (0, 1, -.2), .021, 14), .0095, (1, 1, 1), 8, closed=True); v, n, f, _, uv = M.all(); K.add(v, n, f, 'cuff', FELT, hd(v), uv, ln=ln(v))
    for s in (-1, 1): q, g = project(curve([(s*.054, 1.034, .23), (s*.096, 1.044, .22), (s*.140, 1.024, .20)], 14), head); brow(K, q+g*.003)
    K.sdf(mitts, (-.54, .40, -.06), (.54, .57, .10), .0088, 'mitt', FELT, w_hand)
    for s in (-1, 1): w = (V(*WR)+ARM*.004)*V(s, 1, 1); M = Mesh(); M.tube(around(w, ARM*V(s, 1, 1), .036, 20), .0135, (1, 1, 1), 8, closed=True, flat=1.4); v, n, f, _, uv = M.all(); K.add(v, n, f, 'mitt', KNIT, w_hand(v), uv, mix=1.0)
    K.sdf(boots, (-.17, .0, -.11), (.17, .21, .18), .0095, 'boots', LEATHER, w_boot); K.sdf(soles, (-.18, -.006, -.11), (.18, .034, .18), .0082, 'dark', LEATHER, lambda v: rigid(v, side(v, 10, 13)))
    for s in (-1, 1) if girl else ():                                                                        # laces
        for y, z in ((.098, .066), (.120, .061), (.142, .059)): K.tube([(s*.086-.030, y, z-.012), (s*.086, y+.004, z+.003), (s*.086+.030, y, z-.012)], .0048, 'white', FELT, w_boot, 6)
def brow(K, P): M = Mesh(); M.tube(P, .0095, (1, 1, 1), 8, rad=lambda t: .40+.60*np.sin(np.pi*np.clip(t, 0, 1))**.5); v, n, f, _, uv = M.all(); K.add(v, n, f, 'hair', FELT, hd(v), uv, shade=.8, ln=-1.0, a=np.ones(len(v)))     # ln -1: an eyebrow, the page lifts it

# ---------- the boy ----------
B = Kid(lambda p: np.minimum.reduce([head(p), hair_boy(p), coat_boy(p), legs(p), boots(p), mitts(p), p[..., 1]])); common(B, hair_boy, False); hat(B, BANDS)
B.sdf(coat_boy, (-.46, .33, -.18), (.46, .75, .19), .0108, 'coat', FELT, lambda v: w_coat(v, False), mix=lambda v, n: np.clip(.5+(v[:, 1]-.590)/.06, 0, 1)); B.sdf(legs, (-.18, .10, -.14), (.18, .50, .14), .0125, 'legs', FELT, w_legs); scarf(B)
for s in (-1, 1): B.sdf(lambda p, s=s: smax(ell(p, (s*.098, .435, .118), (.050, .042, .048)), p[..., 1]-.458, .008), (s*.098-.06, .38, .05), (s*.098+.06, .47, .18), .0085, 'coat', FELT, lambda v: w_coat(v, False), shade=lambda v, n: .90)
B.tube([(0, .372, .164), (0, .43, .1655), (0, .50, .160), (0, .57, .146), (0, .635, .128)], .0052, 'gold', LEATHER, lambda v: w_coat(v, False), 6)
B.done('boy')
F = Kid(B.scene); M = Mesh(); M.ball(POM, (.058, .056, .058), (1, 1, 1), 14); v, n, f, _, uv = M.all(); F.add(v, n, f, 'trim', FELT, hd(v), ln=1.0, a=np.ones(len(v))); F.done('boyF')

# ---------- the girl ----------
D = Kid(lambda p: np.minimum.reduce([head(p), hair_girl(p), braid(p), coat_girl(p), tights(p), boots(p), mitts(p), p[..., 1]])); common(D, hair_girl, True); hat(D, ZIG)
D.sdf(coat_girl, (-.46, .27, -.24), (.46, .72, .24), .0108, 'coat', FELT, lambda v: w_coat(v, True)); D.sdf(tights, (-.16, .10, -.13), (.16, .50, .13), .0125, 'legs', KNIT if False else FELT, w_legs); scarf(D, True)
for y in (.425, .355): z = float(skirt(np.array(y)))*.88; D.ball((0, y, z+.004), (.017, .017, .009), 'gold', LEATHER, lambda v: w_coat(v, True), 7)
D.tube(ring(.500, .186, .164, n=44), .0125, 'cuff', FELT, w_belt, 8, closed=True, flat=1.5); D.ball((0, .500, .170), (.024, .020, .010), 'gold', LEATHER, w_belt, 8)
D.done('girl')
F = Kid(D.scene); cw = lambda v: w_coat(v, True); a = np.linspace(0, 2*np.pi, 64, endpoint=False); r = float(skirt(np.array(.31)))+.001
F.tube(np.stack([(r+.0065*np.cos(a*9))*np.sin(a), np.full(64, .312), (r+.0065*np.cos(a*9))*.88*np.cos(a)], -1), .021, 'trim', FELT, cw, 10, closed=True, ln=1.0)
for s in (-1, 1): F.tube(around((V(*WR)-ARM*.012)*V(s, 1, 1), ARM*V(s, 1, 1), .049, 22), .018, 'trim', FELT, w_hand, 9, closed=True, ln=.9); F.tube(around((s*.086, .183, -.002), (0, 1, 0), .052, 22), .0165, 'trim', FELT, w_boot, 9, closed=True, ln=.8)
M = Mesh(); M.ball(POM, (.060, .058, .060), (1, 1, 1), 14); v, n, f, _, uv = M.all(); F.add(v, n, f, 'trim', FELT, hd(v), ln=1.0, a=np.ones(len(v))); F.done('girlF')

# ---------- things: skis and skates sit on the feet, sticks in the hands, the song book moves with the chest; the others have parts of their own ----------
def rbox(p, c, h, r): q = np.abs(p-V(*c))-(V(*h)-r); return np.linalg.norm(np.maximum(q, 0), axis=-1)+np.minimum(q.max(-1), 0)-r
def boxm(c, h, r, turn=None, n=3):
    """a box with round edges as a mesh; turn: function that puts its points in place"""
    h = V(*h); r = min(r, h.min()*.98); a = np.sin(np.linspace(0, np.pi/2, n+1)); b = np.cos(np.linspace(0, np.pi/2, n+1)); vs, ns, fs, k = [], [], [], 0
    for ax in range(3):
        for sg in (-1, 1):
            g = np.concatenate([-a[::-1], a]); q = np.concatenate([np.full(n+1, -1.), np.full(n+1, 1.)]); U, W = np.meshgrid(g, g, indexing='ij'); su1, sw1 = np.meshgrid(q, q, indexing='ij'); N = np.zeros(U.shape+(3,)); N[..., (ax+1) % 3] = U*.7071; N[..., (ax+2) % 3] = W*.7071; N[..., ax] = sg*np.sqrt(np.clip(1-N[..., (ax+1) % 3]**2-N[..., (ax+2) % 3]**2, 0, 1)); core = np.zeros_like(N); core[..., ax] = sg*(h[ax]-r); core[..., (ax+1) % 3] = su1*(h[(ax+1) % 3]-r); core[..., (ax+2) % 3] = sw1*(h[(ax+2) % 3]-r)
            m = len(g); vs.append((core+N*r).reshape(-1, 3)+V(*c)); ns.append(N.reshape(-1, 3))
            for i in range(m-1):
                for j in range(m-1): t = (k+i*m+j, k+(i+1)*m+j, k+(i+1)*m+j+1, k+i*m+j+1); fs += [(t[0], t[1], t[2]), (t[0], t[2], t[3])] if sg > 0 else [(t[0], t[2], t[1]), (t[0], t[3], t[2])]
            k += m*m
    v = np.vstack(vs); nn = np.vstack(ns)
    if turn: v2 = np.array([turn(q) for q in v]); nn = np.array([turn(q+d*.01) for q, d in zip(v, nn)])-v2; nn /= np.linalg.norm(nn, axis=1, keepdims=True); v = v2
    return v, nn, np.array(fs)
def rot(p, c, ax, ang): a = np.radians(ang); q = p-V(*c); i, j = [(1, 2), (2, 0), (0, 1)][ax]; o = q.copy(); o[..., i] = q[..., i]*np.cos(a)+q[..., j]*np.sin(a); o[..., j] = -q[..., i]*np.sin(a)+q[..., j]*np.cos(a); return o
air = lambda p: 9*np.ones(p.shape[:-1]); lum1 = lambda v: np.ones(len(v))
T_ = Kid(air); PALM = V(*WR)+ARM*.050
for s in (-1, 1):
    x = s*.086; ft = on(10 if s < 0 else 13); hn = on(4 if s < 0 else 7)
    T_.tube(curve([(x, -.010, -.40), (x, -.012, -.1), (x, -.012, .30), (x, .004, .46), (x, .052, .57), (x, .088, .605)], 40), .044, 'extra', LEATHER, ft, 12, flat=.24, up=V(0, 1, 0), rad=lambda t: min(1, .55+t*8, .42+(1-t)*5))
    T_.tube([(x, .004, .06), (x, .004, .115)], .060, 'dark', LEATHER, ft, 10, flat=.42, up=V(0, 1, 0)); T_.tube([(x, .004, -.075), (x, .004, -.045)], .046, 'dark', LEATHER, ft, 10, flat=.5, up=V(0, 1, 0))
    p0 = PALM*V(s, 1, 1); T_.tube([p0+V(0, 0, .075), p0+V(0, 0, -.62)], .0085, 'white', LEATHER, hn, 8); T_.tube([p0+V(0, 0, .085), p0+V(0, 0, -.045)], .0155, 'dark', LEATHER, hn, 10); T_.tube(around(p0+V(0, 0, -.565), (0, 0, 1), .034, 16), .0065, 'extra', LEATHER, hn, 6, closed=True)
    [T_.tube([p0+V(0, 0, -.565), p0+V(.034*np.cos(b), .034*np.sin(b), -.565)], .004, 'extra', LEATHER, hn, 5) for b in (0, 2.1, 4.2)]
T_.done('skis')
T_ = Kid(air)
for s in (-1, 1):
    x = s*.086; ft = on(10 if s < 0 else 13); T_.tube(curve([(x, -.036, -.090), (x, -.037, .0), (x, -.037, .10), (x, -.030, .145), (x, -.012, .158)], 24), .0125, 'gold', LEATHER, ft, 8, flat=.38, up=V(1, 0, 0), shade=1.15)
    for z in (-.045, .075): T_.tube([(x, .006, z), (x, -.032, z)], .016, 'gold', LEATHER, ft, 8, flat=.55, up=V(1, 0, 0), rad=lambda t: 1.5-.7*t)
T_.done('skates')
T_ = Kid(air); BC = V(0, .540, .272); face_ = lambda p: rot(p, BC, 0, -52)                                       # the song book, open; its cover looks at us
def back(q): a = np.radians(-52); q = np.array(q, 'f8'); return V(q[0], q[1]*np.cos(a)-q[2]*np.sin(a), q[1]*np.sin(a)+q[2]*np.cos(a))+BC
def side_(q, s=1): a = np.radians(s*13); return back((q[0]*np.cos(a)+q[2]*np.sin(a), q[1], -q[0]*np.sin(a)+q[2]*np.cos(a)))
for s in (-1, 1): [T_.add(*boxm((s*.068, 0, z), hh, .005, lambda q, s=s: side_(q, s), 2), sl, kd, rigid(np.zeros((6*36, 3)), 1), a=np.full(6*36, al)) for z, hh, sl, kd, al in ((0, (.066, .088, .0065), 'extra', LEATHER, .95), (-.0125, (.060, .081, .0085), 'white', FELT, 1))]
for q in ((.045, -.030), (.095, -.018)): T_.sdf(lambda p, q=q: ell(rot(face_(p), (0, 0, 0), 1, 13), (q[0], q[1], .008), (.016, .013, .006)), side_((q[0], q[1], .008))-.03, side_((q[0], q[1], .008))+.03, .0042, 'gold', LEATHER, on(1)); T_.tube([side_((q[0]+.013, q[1], .009)), side_((q[0]+.013, .040+(q[0]-.045)*.24, .009))], .0036, 'gold', LEATHER, on(1), 6)
T_.tube([side_((.058, .040, .009)), side_((.108, .052, .009))], .0062, 'gold', LEATHER, on(1), 6); T_.done('book')

lump = lambda p, k, s: .5*(np.sin(p[..., 0]*k+s+1.1*np.sin(p[..., 1]*k*.8+s*2))*np.cos(p[..., 2]*k*.9-s)+.6*np.sin(p[..., 1]*k*1.7+p[..., 0]*k*.6+s*3))
snowball = lambda c, r, s: (lambda p: ell(p, c, (r, r*.96, r))+.010*lump(p, 14, s)+.004*lump(p, 41, s+1))
T_ = Kid(air); MB, MM, MH = (0, .27, 0), (0, .695, 0), (0, 1.015, 0)                                             # snowman: 0 bottom, 1 middle, 2 head, 3 carrot, 4 hat, 5 scarf, 6 7 arms, 8 buttons
T_.scene = lambda p: np.minimum.reduce([smax(snowball(MB, .325, 1)(p), -p[..., 1], .02), snowball(MM, .235, 2)(p), p[..., 1]+.0])
T_.sdf(lambda p: smax(snowball(MB, .325, 1)(p), .004-p[..., 1], .03), (-.37, -.02, -.37), (.37, .62, .37), .0165, 'white', SNOW, on(0)); T_.sdf(snowball(MM, .235, 2), (-.28, .43, -.28), (.28, .96, .28), .0145, 'white', SNOW, on(1)); T_.scene = lambda p: np.minimum(snowball(MM, .235, 2)(p), snowball(MH, .178, 3)(p)); T_.sdf(snowball(MH, .178, 3), (-.21, .81, -.21), (.21, 1.22, .21), .0125, 'white', SNOW, on(2)); T_.scene = air
onb = lambda c, r, a, b: V(*c)+r*V(np.sin(a)*np.cos(b), np.sin(b), np.cos(a)*np.cos(b))
for s in (-1, 1): T_.ball(onb(MH, .176, s*.36, .20), (.019, .023, .014), 'dark', LEATHER, on(2), 8)
for a in (-.50, -.27, 0, .27, .50): T_.ball(onb(MH, .176, a, -.44+.30*abs(a)**1.5), (.0115, .0115, .009), 'dark', LEATHER, on(2), 6)
e = onb(MH, .165, 0, -.06); T_.tube(curve([e, e+V(.002, .003, .055), e+V(.0, -.002, .115), e+V(.004, .003, .165)], 14), .026, 'extra', FELT, on(3), 10, rad=lambda t: 1-.80*t)
def tophat(p): q = rot(p, (0, 1.155, -.015), 0, -9); q = rot(q, (0, 0, 0), 2, -7); r = np.sqrt(q[..., 0]**2+q[..., 2]**2); brim = smax(np.abs(q[..., 1]+.012*np.cos(2*np.arctan2(q[..., 0], q[..., 2])))-.010, r-.188, .012); top = smax(r-(.118+.10*q[..., 1]), np.abs(q[..., 1]-.085)-.085, .018); return su_(brim, top, .012)
T_.sdf(tophat, (-.23, 1.09, -.24), (.23, 1.38, .22), .0095, 'hat', FELT, on(4)); q = np.linspace(0, 2*np.pi, 32, endpoint=False); a_, b_ = np.radians(-9), np.radians(-7)
def hatp(x, y, z): b = b_; x, y = x*np.cos(b)-y*np.sin(b), x*np.sin(b)+y*np.cos(b); a = a_; return V(x, y*np.cos(a)-z*np.sin(a)+1.155, y*np.sin(a)+z*np.cos(a)-.015)
T_.tube(np.array([hatp(.1235*np.cos(t), .030, .1235*np.sin(t)) for t in q]), .015, 'scarf', FELT, on(4), 8, closed=True, flat=.45)
a = np.linspace(0, 2*np.pi, 44, endpoint=False); T_.tube(np.stack([.152*np.sin(a), .868+.012*np.sin(3*a), .152*np.cos(a)], -1), .036, 'scarf', KNIT, on(5), 12, closed=True); T_.ball((.075, .850, .150), (.040, .038, .032), 'scarf', KNIT, on(5), 10)
for P in ([(.08, .845, .165), (.105, .77, .225), (.115, .69, .245), (.118, .60, .243)], [(.065, .845, .17), (.050, .78, .228), (.045, .72, .247), (.042, .655, .250)]):
    C = curve(P, 30); M = Mesh(); M.tube(C, .042, (1, 1, 1), 12, flat=.30, up=V(0, 0, 1)); v, n, f, _, uv = M.all(); y = (v[:, 1]-P[-1][1])/(P[0][1]-P[-1][1]); T_.add(v, n, f, 'scarf', KNIT, rigid(v, 5), uv, mix=np.maximum(np.clip(1.5-np.abs(y-.17)/.06, 0, 1), np.clip(1.5-np.abs(y-.40)/.06, 0, 1)))
for s, k in ((-1, 6), (1, 7)):
    r0 = V(s*.20, .76, .03); tip = V(s*.47, .93, .09); T_.tube(curve([r0, V(s*.32, .81, .05), V(s*.39, .885, .06), tip], 14), .0135, 'boots', HAIR, on(k), 7, rad=lambda t: 1-.45*t); [T_.tube([V(s*.39, .885, .06), V(s*(.39+dx), .885+dy, .06+dz)], .0085, 'boots', HAIR, on(k), 6, rad=lambda t: 1-.4*t) for dx, dy, dz in ((.085, -.004, .03), (.015, .085, -.01))]
for y, b in ((.775, .34), (.695, .0), (.615, -.34)): T_.ball(onb(MM, .233, .0, b), (.019, .019, .012), 'dark', LEATHER, on(8), 8)
T_.done('man')
T_ = Kid(air); T_.sdf(snowball((0, 0, 0), .178, 5), (-.21, -.21, -.21), (.21, .21, .21), .0135, 'white', SNOW, on(0)); T_.done('ball')

T_ = Kid(air); GW, GH, GL = .235, .165, .036                                                                     # present: 0 box, 1 lid with the bow; half sizes
def bx(c, h, r, slot, kind, k, a=1.0, sh=1.0): v, n, f = boxm(c, h, r); T_.add(v, n, f, slot, kind, rigid(v, k), a=np.clip(a(v, n) if callable(a) else np.full(len(v), a), 0, 1), shade=sh)
inn = lambda v, n: np.where((np.abs(v[:, 0]) < GW-.010) & (np.abs(v[:, 2]) < GW-.010), .35+.5*ss(.05, .30, v[:, 1]), 1.0)                          # darker inside
WT = .007; [bx(c, h, .005, 'coat', LEATHER, 0, inn) for c, h in (((0, GH, GW-WT), (GW, GH, WT)), ((0, GH, -GW+WT), (GW, GH, WT)), ((GW-WT, GH, 0), (WT, GH, GW)), ((-GW+WT, GH, 0), (WT, GH, GW)), ((0, WT, 0), (GW, WT, GW)))]
for c, h in (((0, GH, GW+.002), (.030, GH-.003, .0035)), ((0, GH, -GW-.002), (.030, GH-.003, .0035)), ((GW+.002, GH, 0), (.0035, GH-.003, .030)), ((-GW-.002, GH, 0), (.0035, GH-.003, .030))): bx(c, h, .003, 'scarf', LEATHER, 0)
LY = 2*GH-.026; W2 = GW+.013; [bx(c, h, .007, 'hat', LEATHER, 1, lambda v, n: np.where(n[:, 1] < -.5, .5, 1.0)) for c, h in (((0, LY+2*GL-.010, 0), (W2, .010, W2)), ((0, LY+GL, W2-.006), (W2, GL, .006)), ((0, LY+GL, -W2+.006), (W2, GL, .006)), ((W2-.006, LY+GL, 0), (.006, GL, W2)), ((-W2+.006, LY+GL, 0), (.006, GL, W2)))]
for c, h in (((0, LY+2*GL+.001, 0), (.031, .0035, W2+.004)), ((0, LY+2*GL+.001, 0), (W2+.004, .0035, .031)), ((0, LY+GL, W2+.002), (.031, GL, .0035)), ((0, LY+GL, -W2-.002), (.031, GL, .0035)), ((W2+.002, LY+GL, 0), (.0035, GL, .031)), ((-W2-.002, LY+GL, 0), (.0035, GL, .031))): bx(c, h, .003, 'scarf', LEATHER, 1)
top = LY+2*GL+.004
for s, tw in ((-1, 0), (1, 0), (-1, 1), (1, 1)):                                                                 # bow: four loops and two tails
    ang = (0, np.pi/2.4)[tw]; c, d = np.cos(ang), np.sin(ang); P = []
    for t in np.linspace(0, 1, 22): b = 2*np.pi*t; x = s*(.012+.082*(1-np.cos(b))/2*2*.92); z = .052*np.sin(b)*(1-.2*np.cos(b)); P.append((x*c, top+.030+z*1.0+.02*abs(x)*4*0, x*d*1.0))
    T_.tube(P, .030-.004*tw, 'scarf', LEATHER, on(1), 10, flat=.16, across=(-d, 0, c))
T_.ball((0, top+.026, 0), (.030, .027, .030), 'scarf', LEATHER, on(1), 10)
for s in (-1, 1): T_.tube(curve([(s*.01, top+.014, .01), (s*.045, top+.010, .085), (s*.075, top-.002, .16), (s*.085, top-.004, .215)], 16), .026, 'scarf', LEATHER, on(1), 8, flat=.16, up=V(0, 1, 0))
T_.done('gift')
def bear(p):
    m = sym(p); d = blend([ell(p, (0, .105, 0), (.085, .095, .075)), ell(p, (0, .245, .008), (.088, .080, .078))], .02); d = su_(d, ell(m, (.066, .318, 0), (.030, .030, .018)), .012); d = su_(d, cap(m, (.070, .150, .015), (.118, .100, .055), .031, .028), .015); return su_(d, blend([cap(m, (.050, .050, .02), (.072, .032, .095), .040, .036)], .01), .015)
T_ = Kid(lambda p: np.minimum(bear(p), 9)); T_.sdf(bear, (-.17, -.02, -.10), (.17, .37, .15), .0098, 'hair', FELT, on(0)); T_.sdf(lambda p: ell(p, (0, .222, .075), (.040, .031, .030)), (-.06, .17, .02), (.06, .27, .12), .007, 'trim', FELT, on(0)); T_.sdf(lambda p: ell(p, (0, .100, .045), (.056, .064, .040)), (-.08, .02, -.01), (.08, .18, .10), .008, 'trim', FELT, on(0))
for s in (-1, 1): T_.ball((s*.034, .262, .079), (.0095, .0105, .006), 'dark', LEATHER, on(0), 7); T_.ball((s*.066, .318, .013), (.017, .017, .010), 'trim', FELT, on(0), 7); T_.ball((s*.036, .170, .078), (.030, .021, .012), 'scarf', LEATHER, on(0), 8); T_.ball((s*.0735, .032, .128), (.020, .020, .006), 'trim', FELT, on(0), 7)
T_.ball((0, .236, .103), (.012, .009, .008), 'dark', LEATHER, on(0), 7); T_.ball((0, .170, .083), (.011, .013, .011), 'scarf', LEATHER, on(0), 7); T_.done('bear')

# ---------- the face: eyes and mouth are shallow lenses with their own coordinates (-1..1), the page paints them ----------
E = Mesh()
def lens(c, rx, ry, lift, dome, mark, m=16):
    u = np.linspace(-1, 1, m*2+1); U, W = np.meshgrid(u, u); r = np.maximum(np.abs(U), np.abs(W)); rr = np.sqrt(U**2+W**2)+1e-9; X, Y = U*r/rr, W*r/rr; q, g = project(np.stack([c[0]+X*rx, c[1]+Y*ry, np.full_like(X, .27)], -1).reshape(-1, 3), head, 14); q[:, 0] = c[0]+X.ravel()*rx; q[:, 1] = c[1]+Y.ravel()*ry
    for _ in range(8): q[:, 2] -= head(q)*1.0                                                                 # straight onto the face
    P = q.reshape(m*2+1, -1, 3).copy(); from scipy.ndimage import gaussian_filter; P[..., 2] = gaussian_filter(P[..., 2], 3, mode='nearest'); P[..., 2] += lift+dome*np.sqrt(np.clip(1-X**2-Y**2, 0, 1)); gx = np.gradient(P, axis=1); gy = np.gradient(P, axis=0); N = np.cross(gx, gy); N /= np.linalg.norm(N, axis=2, keepdims=True); N *= np.sign(N[..., 2:3]); k = m*2+1; t = []
    for i in range(k-1):
        for j in range(k-1): a = i*k+j; t += [(a, a+1, a+k+1), (a, a+k+1, a+k)]
    E.add(P.reshape(-1, 3), N.reshape(-1, 3), t, V(mark, 0, 0), np.stack([X, Y], -1).reshape(-1, 2))
lens((-.100, .948), .054, .066, .0045, .015, 0.0); lens((.100, .948), .054, .066, .0045, .015, 1.0); lens((0, .830), .080, .052, .0042, .0, .5, 14)
v, n, f, c, uv = E.all(); parts['face'] = dict(v=v.astype('f4'), n=n.astype('f4'), f=f.astype('i4'), mark=c[:, 0].astype('f4'), uv=uv); print('face', len(v), len(f))
np.savez(sys.argv[1], **{f'{k}_{a}': b for k, p in parts.items() for a, b in p.items()}); print('saved')
