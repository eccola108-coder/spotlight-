"""Santa Claus (task 6): the skeleton, the joints and the face of the children of kids.py, but a round belly, a beard and a coat with fur.
python santa.py <out.npz> -> santa (body), santaF (everything with long fur: beard, brims, pompom), face. Axes and bones as in kids.py.
Colours (SLOT): skin, hair = beard and brows, coat, trim = fur of the coat, legs, boots, mitt, hat, cuff = fur of the hat, dark = belt and soles, gold = buckle."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
SRC = open(f'{HERE}/kids.py').read(); exec(compile(SRC.split('# ---------- the boy ----------')[0], 'kids.py', 'exec'))                     # only its tools: the children themselves are not made again

# ---------- shapes ----------
def trunk(p):
    y = p[..., 1]; d = blend([ell(p, (0, .600, .0), (.168, .118, .138)), ell(p, (0, .462, .034), (.200, .148, .208))], .07)
    r = np.sqrt(p[..., 0]**2+((p[..., 2]-.008)/.93)**2); a = np.arctan2(p[..., 0], p[..., 2]); s = smax((r-(.176+.020*ss(.42, .29, y)+.004*np.cos(a*8)*ss(.38, .29, y)))*.95, np.maximum(.290-y, y-.44), .02); return su_(d, s, .04)
def coat(p): return su_(trunk(p), sleeve(p, .067), .030)
def shell(p): d = np.maximum(ell(p, (0, .950, -.016), (.284, .262, .262)), -ell(p, (0, .87, .27), (.232, .26, .262))); return np.maximum(d, .770-p[..., 1])
def beard(p):
    m = sym(p); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = blend([ell(p, (0, .748, .128), (.172, .095, .108)), ell(p, (0, .668, .158), (.122, .098, .070)), ell(p, (.004, .598, .176), (.060, .062, .042)), cap(m, (.243, .955, .050), (.196, .800, .105), .030, .062)], .045)
    a = np.arctan2(m[..., 0], 1.06-y); lock = np.cos(a*26+5*np.sin(y*15+1.2)*ss(.95, .70, y)); d = d-.0075*lock*ss(.90, .80, y)-.004*np.cos(a*13+y*40)
    return smax(d, -ell(p, (0, .823, .29), (.094, .062, .13)), .016)                                               # the mouth stays free
def tache(p):
    m = sym(p); d = blend([cap(m, (.014, .866, .254), (.070, .856, .252), .022, .027), cap(m, (.070, .856, .252), (.126, .852, .222), .027, .019), cap(m, (.126, .852, .222), (.160, .876, .196), .019, .007)], .014); return d-.0028*np.cos((p[..., 1]-.15*m[..., 0])*330)
HC = curve([(0, 1.05, -.02), (.025, 1.115, -.03), (.105, 1.170, -.045), (.205, 1.160, -.045), (.285, 1.100, -.030), (.318, 1.030, -.012)], 40); HR = lambda t: .165*(1-t)**1.15+.030
def pants(p): return tights(p)-.006
def cone(p):
    y = p[..., 1]; q = turn(p, -TILT); d = smax(ell(q, (0, 1.045, 0), (.284, .200, .268)), 1.045-q[..., 1], .01); n = len(HC)-1
    for i in range(0, n, 3): j = min(n, i+3); d = su_(d, cap(p, HC[i], HC[j], HR(i/n), HR(j/n)), .035)
    return d+.006*np.cos(p[..., 0]*62+p[..., 1]*20)*ss(1.12, 1.20, y)*ss(-.05, .08, p[..., 0])                                  # soft folds where it bends
scene = lambda p: np.minimum.reduce([head(p), coat(p), beard(p), pants(p), boots(p), mitts(p), cone(p), p[..., 1]])

def loop(fn, c, y, n=60, off=0.0, wob=0.0):
    """closed line round a body at the height y, off = distance from its skin"""
    P = []
    for a in np.linspace(0, 2*np.pi, n, endpoint=False):
        u = V(np.sin(a), 0, np.cos(a)); lo, hi = 0., .5
        for _ in range(26): t = (lo+hi)/2; lo, hi = (t, hi) if fn((V(c[0], y, c[1])+u*t)[None])[0] < off else (lo, t)
        P.append(V(c[0], y+wob*np.cos(a*8), c[1])+u*lo)
    return np.array(P)
def sweep(R, n, sm=60):
    """closed band from loops: R[k][i], k = place in the cross section"""
    P = np.stack(R); m = len(P); gu = np.roll(P, -1, 1)-np.roll(P, 1, 1); gv = np.roll(P, -1, 0)-np.roll(P, 1, 0); N = np.cross(gu, gv); N /= np.linalg.norm(N, axis=2, keepdims=True)+1e-12; c = P.mean(0, keepdims=True); N *= np.sign((N*(P-c)).sum()); f = []
    for k in range(m):
        for i in range(n): a, b, c_, d = k*n+i, k*n+(i+1) % n, ((k+1) % m)*n+(i+1) % n, ((k+1) % m)*n+i; f += [(a, b, c_), (a, c_, d)]
    v = P.reshape(-1, 3); nn = N.reshape(-1, 3); f = np.array(f); q = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (q*nn[f[:, 0]]).sum(1) < 0; f[fl] = f[fl][:, ::-1]; return v, nn, f

cw = lambda v: w_coat(v, True)
def w_beard(v): W = np.zeros((len(v), 15)); t = .55*ss(.74, .58, v[:, 1]); W[:, 14] = 1-t; W[:, 1] = t; return four(W+1e-9)

class Fig(Kid):
    def sdf(s, fn, lo, hi, h, *a, hide=(), **k):
        """like in kids.py, but what always lies deep inside a neighbour (hide: its shape) is left out"""
        v = super().sdf(fn, lo, hi, h, *a, **k); p = s.P[-1]; q = np.zeros(len(v), bool)
        for g, d in hide: q |= g(v) < -d
        f = p['f'][~q[p['f']].all(1)]; u, i = np.unique(f, return_inverse=True); p['f'] = i.reshape(-1, 3).astype('i4')
        for n in p: p[n] = p[n][u] if n != 'f' else p[n]
        return v[u]

# ---------- the body ----------
K = Fig(scene)
def blush(v, n): x = np.abs(v[:, 0]); return np.clip(1.0*np.exp(-(((x-.160)/.056)**2+((v[:, 1]-.880)/.040)**2))*(v[:, 2] > .05)+1.0*np.exp(-((v[:, 0]/.034)**2+((v[:, 1]-.896)/.030)**2+((v[:, 2]-.276)/.030)**2))+.5*np.exp(-((x-.29)/.02)**2), 0, 1)
def shead(p): return su_(head(p), ell(p, (0, .897, .258), (.036, .031, .034)), .014)                                               # the children's face with a bigger nose
K.sdf(shead, (-.32, .69, -.28), (.32, 1.23, .32), .0135, 'skin', SKIN, hd, mix=blush, hide=((cone, .014), (shell, .014), (beard, .016))); K.sdf(shell, (-.33, .74, -.31), (.33, 1.24, .30), .0155, 'hair', HAIR, hd, hide=((head, .010), (cone, .014)))
for s in (-1, 1):                                                                                                                # bushy brows; ln -1: the page lifts them
    q, g = project(curve([(s*.040, 1.028, .235), (s*.094, 1.046, .22), (s*.152, 1.016, .195)], 14), head); M = Mesh(); M.tube(q+g*.008, .0185, (1, 1, 1), 9, rad=lambda t: (.50+.50*np.sin(np.pi*np.clip(t*.9+.08, 0, 1))**.6)*(1+.10*np.sin(t*24))); v, n, f, _, uv = M.all(); K.add(v, n, f, 'hair', FELT, hd(v), uv, ln=-1.0, a=np.ones(len(v)))
K.sdf(cone, (-.32, 1.00, -.31), (.38, 1.38, .31), .0140, 'hat', FELT, hd, hide=((head, .008), (shell, .012)))
K.sdf(mitts, (-.54, .40, -.06), (.54, .57, .10), .0092, 'mitt', FELT, w_hand)
K.sdf(boots, (-.17, .0, -.11), (.17, .21, .18), .0104, 'boots', LEATHER, w_boot, hide=((soles, .006),)); K.sdf(soles, (-.18, -.006, -.11), (.18, .034, .18), .0088, 'dark', LEATHER, lambda v: rigid(v, side(v, 10, 13)), hide=((boots, .006),))
K.sdf(coat, (-.46, .26, -.24), (.46, .75, .26), .0120, 'coat', FELT, cw); K.sdf(pants, (-.18, .10, -.14), (.18, .50, .14), .0135, 'legs', FELT, w_legs, hide=((trunk, .035), (boots, .012)))
BY, BH, N_ = .440, .031, 56; prof = [(-.006, -1), (.007, -1), (.0135, -.84), (.0145, 0), (.0135, .84), (.007, 1), (-.006, 1)]                 # belt: lies on the belly
v, n, f = sweep([loop(trunk, (0, .015), BY+BH*k, N_, o) for o, k in prof], N_); K.add(v, n, f, 'dark', LEATHER, cw(v))
def fz(x, y, o):                                                                                                                 # point in front of the belly
    lo, hi = 0., .5
    for _ in range(26): t = (lo+hi)/2; lo, hi = (t, hi) if trunk(np.array([[x, y, t]]))[0] < 0 else (lo, t)
    return V(x, y, lo+o)
bw, bh = .050, .043; B_ = [fz(bw*np.sign(np.cos(a))*abs(np.cos(a))**.35, BY+bh*np.sign(np.sin(a))*abs(np.sin(a))**.35, .020) for a in np.linspace(0, 2*np.pi, 36, endpoint=False)]
K.tube(B_, .0085, 'gold', LEATHER, cw, 8, closed=True); K.tube([fz(x, BY, o) for x, o in ((-.050, .024), (-.02, .027), (.012, .026), (.030, .020))], .0065, 'gold', LEATHER, cw, 7)
K.done('santa')

# ---------- long fur ----------
F = Fig(scene)
F.sdf(beard, (-.32, .50, -.02), (.32, 1.02, .30), .0115, 'hair', FELT, w_beard, hide=((head, .012),), ln=lambda v: .10+.50*ss(.86, .72, v[:, 1])*ss(.05, .11, np.sqrt(v[:, 0]**2+(v[:, 1]-.823)**2)))
F.sdf(tache, (-.19, .80, .16), (.19, .91, .32), .0085, 'hair', FELT, hd, hide=((head, .008),), ln=.16)
a = np.linspace(0, 2*np.pi, 54, endpoint=False); q = turn(np.stack([.284*np.sin(a), np.full(54, 1.058), .270*np.cos(a)], -1)); F.tube(q, .036, 'cuff', FELT, hd, 11, closed=True, ln=.75, flat=1.12)
M = Mesh(); M.ball(HC[-1]+V(.006, -.035, .004), (.058, .057, .058), (1, 1, 1), 11); v, n, f, _, uv = M.all(); F.add(v, n, f, 'cuff', FELT, hd(v), ln=1.0, a=np.ones(len(v)))
F.tube(loop(trunk, (0, .008), .305, 60, .002), .0215, 'trim', FELT, cw, 9, closed=True, ln=.65)
for ys in ((.325, .398), (.484, .620)): F.tube([fz(0, y, .001) for y in np.linspace(*ys, 9)], .029, 'trim', FELT, cw, 9, flat=.55, up=V(0, 0, 1), ln=.55)
a = np.linspace(0, 2*np.pi, 40, endpoint=False); F.tube(np.stack([.128*np.sin(a), .700-.014*np.cos(a), .004+.120*np.cos(a)], -1), .034, 'trim', FELT, on(1), 9, closed=True, ln=.6)
for s in (-1, 1): F.tube(around((V(*WR)-ARM*.014)*V(s, 1, 1), ARM*V(s, 1, 1), .050, 22), .0195, 'trim', FELT, w_hand, 8, closed=True, ln=.7); F.tube(around((s*.086, .182, -.002), (0, 1, 0), .053, 22), .0175, 'trim', FELT, w_boot, 8, closed=True, ln=.6)
F.done('santaF')
for k in parts: parts[k]['uv'][:] = 0                                                                                            # nothing here is knitted: no map coordinates
exec(compile(SRC[SRC.index('E = Mesh()\ndef lens'):].replace('mark, m=16', 'mark, m=11').replace('.5, 14)', '.5, 10)'), 'kids.py', 'exec'))                                                         # the face, and saving
