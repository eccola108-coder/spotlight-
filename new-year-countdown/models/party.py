"""Small things of the party door (task 9, "Party rules"). python party.py <out.npz> -> hair, choco, pack, bubble. FONT = playpen700.ttf. Axes as in kids.py; every part has only bone 0.
hair    the boy without his hat: lies over the cap of hair that he already has, bone 0 = his head (14), points of the standing child
choco   bar of chocolate, held at y 0, points up: boots = chocolate, hat = sleeve, trim = band, white = foil
pack    small present, 0 in the middle of the box: coat = paper, trim = dots, scarf = ribbon
bubble  "Thank you!", 0 at the tip of the tail, looks to +z: trim = paper, hat = rim, dark = letters"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
SRC = open(f'{HERE}/kids.py').read(); exec(compile(SRC.split('# ---------- the boy ----------')[0], 'kids.py', 'exec'))                     # only its tools
_s = SRC.index('def rbox('); exec(compile(SRC[_s:SRC.index('air = lambda', _s)], 'kids.py', 'exec'))                                       # box with round edges
from scipy.spatial import Delaunay; from scipy.ndimage import gaussian_filter, map_coordinates; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from skimage.measure import find_contours; from PIL import Image, ImageDraw, ImageFont
air = lambda p: 9*np.ones(p.shape[:-1]); one = lambda v: np.ones(len(v)); b0 = on(0)

# ---------- hair ----------
HC, HR = V(0, .965, -.008), V(.281, .262, .262)                                                              # the cap of hair in kids.py
def at(az, el, o=0.0): a, e = np.radians(az), np.radians(el); d = V(np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)); return HC+d*(HR+o)
def lock(az0, el0, az1, el1, r, tip=.006, bend=0, n=13):
    """a strand on the skull: from its root to its tip, mostly sunk into the cap of hair; tip = how far its end stands off"""
    P = []; T = np.linspace(0, 1, n)
    for t in T: P.append(at(az0+(az1-az0)*t**1.15+bend*np.sin(np.pi*t), el0+(el1-el0)*t, -.034+.030*ss(.25, 1, t)+tip*t**3))
    return np.array(P), r*(.80+.28*np.sin(np.pi*np.minimum(1, T*1.1))-.74*ss(.42, 1, T))
LOCKS = [lock(*a) for a in (
    # the front: swept to one side from a parting
    (46, 78, -14, 19, .066, .018, 16), (20, 80, -50, 20, .068, .012, 8), (58, 72, 24, 18, .060, .022, 8), (62, 66, 56, 13, .060, .014, 0),
    # sides
    (-40, 78, -86, 3, .070, .006, -4), (84, 72, 86, -1, .068, .008, 4), (-86, 70, -118, -12, .070, .008, 0), (108, 68, 116, -14, .068, .010, 6),
    # back, down to the neck
    (-120, 70, -150, -27, .072, .012, 4), (138, 72, 142, -28, .070, .014, 6), (172, 74, 174, -33, .072, .016, 8),
    # shorter ones on top of them
    (-70, 84, -104, 26, .056, .026, 0), (120, 84, 128, 22, .058, .028, 8), (190, 84, 200, 16, .058, .018, 6))]
def strand(P, r): P = curve(P, 15); return P, np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
TUFT = [strand(P, r) for P, r in (([(-.030, 1.170, -.030), (.010, 1.236, -.034), (.058, 1.288, -.020), (.116, 1.290, .006)], (.060, .048, .035, .018)),
                                  ([(-.010, 1.170, -.070), (-.022, 1.246, -.080), (-.004, 1.306, -.084), (.042, 1.338, -.070)], (.060, .046, .033, .018)),
                                  ([(-.020, 1.160, -.080), (-.066, 1.216, -.092), (-.112, 1.252, -.098), (-.160, 1.252, -.092)], (.056, .046, .034, .018)))]
def chain(p, P, r):
    d = 9*np.ones(p.shape[:-1])
    for i in range(len(P)-1): d = np.minimum(d, cap(p, P[i], P[i+1], r[i], r[i+1]))
    return d
def mop(p):
    d = np.maximum(ell(p, HC, HR+.004), 1.085-p[..., 1]-.10*ss(.12, -.10, p[..., 2]))                                                   # closes the grooves, then goes under the old hair
    for P, r in LOCKS: d = su_(d, chain(p, P, r), .014)
    t = 9*np.ones(p.shape[:-1])
    for P, r in TUFT: t = su_(t, chain(p, P, r), .010)
    return su_(d, t, .045)
K = Kid(lambda p: np.minimum.reduce([head(p), hair_boy(p), mop(p)])); v, n, f = grid(mop, (-.40, .84, -.40), (.40, 1.40, .38), .0198)
old = np.minimum(head(v), hair_boy(v)) < -.007; f = f[~old[f].all(1)]; c = connected_components(coo_matrix((one(f), (f[:, 0], f[:, 1])), (len(v),)*2), False)[1][f[:, 0]]; f = f[np.bincount(c)[c] > 40]; u, i = np.unique(f, return_inverse=True); v, n, f = v[u], n[u], i.reshape(-1, 3)                              # what lies inside the head is never seen
K.add(v, n, f, 'hair', HAIR, b0(v), shade=.94+.10*np.sin(v[:, 1]*60+v[:, 0]*40)*np.cos(v[:, 0]*70)); K.done('hair')

# ---------- chocolate ----------
K = Kid(air)
def bx(c, h, r, slot, kind, k=2, **e): v, n, f = boxm(c, h, r, None, k); K.add(v, n, f, slot, kind, b0(v), a=one(v), **e)
bx((0, .148, 0), (.0475, .050, .0070), .004, 'boots', LEATHER, 1, shade=.80)
for i in range(3):
    for j in range(3): bx(((i-1)*.0325, .1840-j*.0320, 0), (.0152, .0150, .0110), .0058, 'boots', LEATHER, 1)
bx((0, .054, 0), (.0535, .054, .0140), .0065, 'hat', LEATHER, 1); bx((0, .070, 0), (.0550, .0125, .0155), .0065, 'trim', LEATHER, 1)
def loop(hx, hz, r, m=40):                                                                                    # round rectangle, seen from above
    a = np.linspace(0, 2*np.pi, 721); q = (np.abs(np.cos(a))**7+np.abs(np.sin(a))**7)**(-1/7); L = np.append(0, np.cumsum(np.hypot(np.diff(hx*np.cos(a)*q), np.diff(hz*np.sin(a)*q)))); a = np.interp(np.arange(m)/m*L[-1], L, a); c, s = np.cos(a), np.sin(a); k = 7; q = (np.abs(c)**k+np.abs(s)**k)**(-1/k); return np.stack([hx*c*q, hz*s*q], 1), np.stack([c*abs(c)**3/hx, s*abs(s)**3/hz], 1)
m = 44; rs = np.random.RandomState(4); jag = np.where(np.arange(m) % 2, .0, .0065)+rs.uniform(-.0025, .0045, m); rows = []
for y, o, j in ((.100, .0, 0), (.112, .0012, 0), (.1215, .0040, 1), (.1215, .0028, 1), (.106, -.0012, 0)): q, w = loop(.0505+o, .0118+o, 0, m); wob = .0010*rs.uniform(-1, 1, m)*(o > 0); rows.append(np.stack([q[:, 0], y+j*jag, q[:, 1]*(1+wob*60)], 1))
P = np.array(rows); w = np.stack([w[:, 0], w[:, 0]*0, w[:, 1]], 1); w /= np.linalg.norm(w, axis=1, keepdims=True); w = w+rs.uniform(-.35, .35, (m, 3)); w /= np.linalg.norm(w, axis=1, keepdims=True); N = np.array([w, w, w, -w, -w]); f = []
for i in (0, 1, 3):
    for j in range(m): a, b, c, d = i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j; f += [(a, b, c), (a, c, d)]
f = np.array(f); v = P.reshape(-1, 3); n = N.reshape(-1, 3); k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*n[f].sum(1)).sum(1) < 0; f[fl] = f[fl][:, ::-1]; K.add(v, n, f, 'white', LEATHER, b0(v), a=np.where(np.arange(len(v)) >= 3*m, .6, 1.0)); K.done('choco')

# ---------- small present ----------
K = Kid(air); X, Y, Z = .100, .085, .092
bx((0, 0, 0), (X, Y, Z), .013, 'coat', LEATHER, 2)
def dot(c, ax, sg, r=.0100, m=8):
    a = np.linspace(0, 2*np.pi, m, endpoint=False); q = np.zeros((2*m+1, 3)); n = np.zeros((2*m+1, 3)); i, j = [(1, 2), (2, 0), (0, 1)][ax]
    for k, (s, h) in enumerate(((1, -.001), (.74, .0024))): q[k*m:k*m+m, i] = r*s*np.cos(a); q[k*m:k*m+m, j] = r*s*np.sin(a); q[k*m:k*m+m, ax] = sg*h; n[k*m:k*m+m, i] = np.cos(a)*(.8, .3)[k]; n[k*m:k*m+m, j] = np.sin(a)*(.8, .3)[k]; n[k*m:k*m+m, ax] = sg*(.6, .95)[k]
    q[-1, ax] = sg*.0028; n[-1, ax] = sg; f = []
    for t in range(m): u = (t+1) % m; f += [(t, u, m+u), (t, m+u, m+t), (m+t, m+u, 2*m)]
    f = np.array(f); f = f if sg > 0 else f[:, ::-1]; K.add(q+V(*c), n, f, 'trim', LEATHER, b0(q), a=one(q))
D = ((-.064, .050), (-.036, .014), (-.066, -.020), (-.036, -.056), (.064, .050), (.036, .014), (.066, -.020), (.036, -.056))
for x, y in D: dot((x, y, Z), 2, 1); dot((-x, y, -Z), 2, -1); dot((X, y, x*.92), 0, 1); dot((-X, y, -x*.92), 0, -1)
for x, z in ((-.060, .058), (.060, .060), (-.062, -.056), (.060, -.058)): dot((x, Y, z), 1, 1)
W = .0165; T = .0026
for s in (-1, 1): bx((0, 0, s*(Z+T*.4)), (W, Y+T, T), .0020, 'scarf', LEATHER, 1); bx((s*(X+T*.4), 0, 0), (T, Y+T, W), .0020, 'scarf', LEATHER, 1)
bx((0, Y+T*.4, 0), (W, T, Z+T), .0020, 'scarf', LEATHER, 1); bx((0, Y+T*.45, 0), (X+T, T, W), .0020, 'scarf', LEATHER, 1); top = Y+.004
for s, ang, ln, up in ((-1, 12, .078, .030), (1, 12, .078, .030), (-1, 74, .060, .022), (1, 74, .060, .022)):                                                       # four loops
    c, d = np.cos(np.radians(ang)), np.sin(np.radians(ang)); P = []
    for t in np.linspace(0, 1, 15): b = 2*np.pi*t; x = s*ln*.5*(1-np.cos(b))+s*.004; y = .030*np.sin(b)*(.55+.45*(1-np.cos(b))/2*1.3)+up*(1-np.cos(b))/2; P.append((x*c, top+.012+y, x*d))
    K.tube(P, .0185, 'scarf', LEATHER, b0, 6, flat=.16, across=(-d, 0, c))
K.ball((0, top+.015, 0), (.0185, .0170, .0185), 'scarf', LEATHER, b0, 6)
for s in (-1, 1): K.tube(curve([(s*.006, top+.010, .008), (s*.028, top+.010, .050), (s*.044, top+.004, .086), (s*.050, top-.016, .104), (s*.056, top-.048, .108)], 10), .0145, 'scarf', LEATHER, b0, 6, flat=.16, across=(1, 0, -.35*s))
K.done('pack')

# ---------- speech bubble ----------
K = Kid(air); BC, BH = V(.330, .335), V(.452, .208)                                                          # middle and half size of the balloon, without its rim
def balloon(p):
    q = np.abs((p-BC)/BH); k = 3.5; d = ((q[..., 0]**k+q[..., 1]**k)**(1/k)-1)*BH.min(); a, b = V(.0, .024), V(.125, .200); t = np.clip(((p-a)@(b-a))/((b-a)@(b-a)), 0, 1); w = np.linalg.norm(p-a-t[..., None]*(b-a)-V(.018, -.016)*np.sin(np.pi*t)[..., None], axis=-1)-(.004+.064*t**1.15)
    return su_(d, w, .062)
def outlines(img, h, org, level=0.0, step=.010):
    """contours of a picture as even points, the inside at the left hand"""
    out = []
    for c in find_contours(img, level):
        q = np.stack([c[:-1, 1]*h+org[0], c[:-1, 0]*h+org[1]], 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([q, q[:1]]), axis=0), axis=1))]); m = max(9, int(L[-1]/step))
        if L[-1] < .02: continue
        t = np.arange(m)/m*L[-1]; q = np.stack([np.interp(t, L, np.append(q[:, i], q[0, i])) for i in (0, 1)], 1); T = np.roll(q, -1, 0)-np.roll(q, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([T[:, 1], -T[:, 0]], 1); g = map_coordinates(img, ((q+N*h*2-V(*org))/h)[:, ::-1].T, order=1)
        out.append((q, N if g.mean() > level else -N))                                                          # the picture grows to the outside
    return out
def fill(P, inside):
    t = Delaunay(P).simplices; t = t[inside(P[t].mean(1))]; a = P[t]; c = (a[:, 1, 0]-a[:, 0, 0])*(a[:, 2, 1]-a[:, 0, 1])-(a[:, 1, 1]-a[:, 0, 1])*(a[:, 2, 0]-a[:, 0, 0]); t = t[np.abs(c) > 1e-9]; c = c[np.abs(c) > 1e-9]; t[c < 0] = t[c < 0][:, ::-1]; return t
def ears(P, idx):
    """triangles of a simple outline that runs to the left"""
    x = lambda a, b, c: (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); I = list(idx); out = []
    while len(I) > 3:
        best = None
        for k in range(len(I)):
            a, b, c = P[I[k-1]], P[I[k]], P[I[(k+1) % len(I)]]; w = x(a, b, c)
            if w <= 1e-10: continue
            if any(x(a, b, P[q]) >= 0 and x(b, c, P[q]) >= 0 and x(c, a, P[q]) >= 0 for q in I if min(np.abs(P[q]-u).max() for u in (a, b, c)) > 1e-9): continue
            s = w/max(((u-v)**2).sum() for u, v in ((a, b), (b, c), (c, a)));  best = max(best or (0, 0), (s, k))
        k = best[1] if best else 0; out.append((I[k-1], I[k], I[(k+1) % len(I)])); I.pop(k)
    return out+[tuple(I)]
def letters(rings):
    """outlines with holes -> points, triangles: every hole is tied to its outline by a cut"""
    area = lambda q: .5*(q[:, 0]*np.roll(q[:, 1], -1)-q[:, 1]*np.roll(q[:, 0], -1)).sum(); inn = lambda c, q: sum(((a[1] > c[1]) != (b[1] > c[1])) and c[0] < (b[0]-a[0])*(c[1]-a[1])/(b[1]-a[1])+a[0] for a, b in zip(q, np.roll(q, -1, 0))) % 2
    P = np.vstack(rings); o = np.cumsum([0]+[len(r) for r in rings]); hole = [any(inn(r[0], q) for q in rings if q is not r) for r in rings]; ids = [list(range(o[i], o[i+1]))[::1 if (area(r) > 0) != hole[i] else -1] for i, r in enumerate(rings)]; t = []
    for i, r in enumerate(rings):
        if hole[i]: continue
        I = ids[i]
        for h_ in range(len(rings)):
            if hole[h_] and inn(rings[h_][0], r): H = ids[h_]; d = ((P[I][:, None]-P[H][None])**2).sum(2); a, b = np.unravel_index(d.argmin(), d.shape); I = I[:a+1]+H[b:]+H[:b+1]+I[a:]
        t += ears(P, I)
    return P, np.array(t)
def sheet(rows):
    """rows of points round a contour -> triangles; normals decide which side is outside"""
    P = np.array([r[0] for r in rows]); N = np.array([r[1] for r in rows]); m = P.shape[1]; f = []
    for i in range(len(P)-1):
        for j in range(m): a, b, c, d = i*m+j, i*m+(j+1) % m, (i+1)*m+(j+1) % m, (i+1)*m+j; f += [(a, b, c), (a, c, d)]
    v = P.reshape(-1, 3); n = N.reshape(-1, 3); n = n/np.linalg.norm(n, axis=1, keepdims=True); f = np.array(f); k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*n[f].sum(1)).sum(1) < 0; f[fl] = f[fl][:, ::-1]; return v, n, f
xyz = lambda q, z: np.column_stack([q, np.broadcast_to(z, len(q))]); TH = .019
puff = lambda q: TH+.012*ss(.0, .17, -balloon(q))                                                             # the paper swells a little towards the middle
h = .004; gx, gy = np.meshgrid(np.arange(-.20, .86, h), np.arange(-.04, .60, h)); (ring_, nr), = outlines(balloon(np.stack([gx, gy], -1)), h, (-.20, -.04), 0, .028)
g = np.stack(np.meshgrid(np.arange(-.1, .8, .062), np.arange(.05, .55, .062)), -1).reshape(-1, 2); g = g[balloon(g) < -.035]; P = np.vstack([ring_, g]); t = fill(P, lambda q: balloon(q) < .004)
z = puff(P); e = 1e-3; nz = np.stack([-(puff(P+V(e, 0))-puff(P-V(e, 0)))/(2*e), -(puff(P+V(0, e))-puff(P-V(0, e)))/(2*e), one(P)], 1); nz /= np.linalg.norm(nz, axis=1, keepdims=True); K.add(xyz(P, z), nz, t, 'trim', FELT, b0(P), a=one(P)); K.add(xyz(P, -TH), np.tile(V(0, 0, -1), (len(P), 1)), t[:, ::-1], 'trim', FELT, b0(P), a=one(P))
rows = [(xyz(ring_+nr*(.0155*np.cos(a)-.002), .0265*np.sin(a)), xyz(nr*np.cos(a)/.0155, np.sin(a)/.0265)) for a in np.radians((-125, -75, -25, 25, 75, 125))]; v, n, f = sheet(rows); K.add(v, n, f, 'hat', FELT, b0(v), a=one(v))
def text(s, em, c):
    px = 260; F = ImageFont.truetype(os.environ.get('FONT', 'playpen700.ttf'), px); w = int(F.getlength(s))+120; im = Image.new('L', (w, px*2), 0); ImageDraw.Draw(im).text((60, px*1.4), s, 255, F, anchor='ls'); a = gaussian_filter(np.asarray(im, 'f8')/255, 5)[::-1]; hh = em/px; org = (c[0]-w*hh/2, c[1]-(px*.6)*hh)
    rs = outlines(-a, hh, org, -.42, .0150); up = .013; bev = .0042; P, t = letters([q-n*bev for q, n in rs]); K.add(xyz(P, puff(P)+up), np.tile(V(0, 0, 1), (len(P), 1)), t, 'dark', FELT, b0(P), a=one(P), shade=.62)
    for q, n in rs: i = q-n*bev; v, m, f = sheet([(xyz(i, puff(i)+up), xyz(n*.25, .97)), (xyz(q, puff(q)+up-bev), xyz(n, .45)), (xyz(q, puff(q)-.002), xyz(n, 0.))]); K.add(v, m, f, 'dark', FELT, b0(v), a=one(v), shade=.62)
text('Thank', .170, (BC[0], BC[1]+.012)); text('you!', .170, (BC[0]-.008, BC[1]-.130)); K.done('bubble')
for k, p in parts.items(): print(k, 'from', p['v'].min(0).round(3), 'to', p['v'].max(0).round(3))
print('all', sum(len(p['f']) for p in parts.values()), 'triangles'); np.savez(sys.argv[1], **{f'{k}_{a}': b for k, p in parts.items() for a, b in p.items()}); print('saved')
