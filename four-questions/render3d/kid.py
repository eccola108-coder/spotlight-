"""The people of the lesson: one friendly way to make a head, eyes, hair, hands and clothes for everybody."""
import numpy as np, bpy
from clay import *
from look import mat, hairmat
PI = np.pi
SKIN = '#f2c3a2'
def M_skin(): return mat('skin', None, rough=.46, sss=.22, scale=.010, spec=.38, bump=('noise', 260, .05, .0004))

class Head:
    """o = centre of the head, R = its turning; everything below is in the head's own space"""
    def __init__(s, o, R, skin=SKIN, eye='#5b3a26', hair='#7a3a26', mouth='smile', mw=.036, mh=.030, mz=-.058, up=.012, gaze=(0, 0), brow=.0, browtilt=0, lash=False, blush=1.0, cheek=(0, 0), lid=0, paint=None, nose=None, teeth=True, chew=None, vox=.0021):
        s.o, s.R = A(*o), R; s.gaze = gaze; pud = [.0, .0] if chew is None else chew
        base = uni(ell((0, .014, .034), (.134, .130, .124)), (ell((0, -.010, -.042), (.112, .104, .080)), .07), (sph((-.056, -.056, -.052), .048 + pud[0]), .05), (sph((.056, -.056, -.052), .048 + pud[1]), .05), (ell((0, -.070, -.094), (.036, .032, .024)), .05))
        for x in (-1, 1): base = uni(base, ('-', ell((x * .050, -.142, .008), (.034, .030, .038)), .045))      # a soft hollow for each eye
        s.base = base; E = s.E = [(A(x * .0500, -.0850, .002), A(.0360, .0350, .0450), rot(0, 0, x * 14) @ rot(-3, 0, 0)) for x in (-1, 1)]
        f = base
        zc = s.zc = lambda x: .70 - lid - .34 * x * x
        for i, (c, r, Q) in enumerate(E):
            sg = 2 * i - 1; f = uni(f, (ell(c, r + .0030, Q), .010)); f = uni(f, ('-', ell(c - A(0, .0085, 0), r - .0014, Q), .0022))
            def lidf(P, c=c, r=r, Q=Q, sg=sg): q = ((P - c) @ Q) / r; return smax(ell(c, r + .0030, Q)(P), (zc(q[..., 0]) - .07 * q[..., 0] * sg - q[..., 2]) * r[2] * .9, .0015)
            f = uni(f, (lidf, .0030))
        f = uni(f, (ell((0, -.126, -.030), (.0140, .0130, .0112)), .018))
        for x in (-1, 1): f = uni(f, (ell((x * .133, .010, -.012), (.013, .025, .034), rot(0, x * -8, x * -24)), .012), ('-', ell((x * .144, .000, -.012), (.008, .013, .020), rot(0, x * -8, x * -24)), .006))
        f = uni(f, (cap((0, .022, -.06), (0, .030, -.17), .043, .046), .03))
        yT = lambda x: mz + up * (x / mw) ** 2
        def surf(x, z):
            y = np.full(np.shape(x), -.22)
            for _ in range(50): y = y + np.clip(base(np.stack([x, y, z], -1)), 0, .02) * .8
            return y
        s.surf = surf; wide = mouth in ('open', 'big')
        def pat(P):
            x, z = P[..., 0], P[..., 2]; u = np.clip(1 - (x / mw) ** 2, 0, 1); d = np.maximum(z - yT(x), yT(x) - mh * u ** .55 - z); return np.where(np.abs(x) >= mw, np.hypot(np.abs(x) - mw, z - yT(mw)), d * .85)
        if wide: f0 = f; f = uni(f0, (lambda P: np.maximum(np.maximum(np.abs(pat(P) - .0015) - .0028, base(P) - .0012), P[..., 1] + .06), .006), ('-', lambda P: smax(pat(P), P[..., 1] + .070, .004), .0035))
        elif mouth == 'o': c = A(0, float(surf(np.array(0.), np.array(mz))), mz); f = uni(f, (tor(c + A(0, .001, 0), .0125, .0062, rot(90)), .010), ('-', cap(c - A(0, .02, 0), c + A(0, .035, 0), .0080), .004)); s.oc = c
        else:
            t = np.linspace(-1, 1, 13); L = np.stack([t * mw, surf(t * mw, yT(t * mw)), yT(t * mw)], -1); s.line = tube(L, .0021 + .0009 * (1 - np.abs(t)), 3); f = uni(f, ('-', s.line, .0050))
            for e in (L[0], L[-1]): f = uni(f, ('-', sph(e + A(np.sign(e[0]) * .002, -.003, .001), .0050), .009))
        if nose is not None: pass
        s.f = f; s.pat = pat; sk = lin(skin); warm = lin('#d9775f'); deep = lin('#8e3a34')
        def col(P):
            x, y, z = P.T; c = np.tile(sk, (len(P), 1)); ck = np.hypot(np.hypot(np.abs(x) - .074, z + .040), (y + .085) * .8); c = mix(c, warm, .55 * blush * ss(.050, .006, ck)); c = mix(c, warm, .20 * ss(.026, .006, np.hypot(x, z + .027)) * (y < -.1)); c = mix(c, warm, .26 * ss(.118, .140, np.abs(x)))
            for q, r, Q in E: k = ell(q, r, Q)(P); c = mix(c, lin('#c07a5c'), .45 * ss(.006, .0, k))
            front = y < -.05
            if wide: q = pat(P); ins = (q < .0015) & (base(P) < -.0030) & front; c = mix(c, lin('#c4584f'), .50 * ss(.0075, .0030, q) * front); c = np.where(ins[:, None], lin('#6d1f24'), c)
            elif mouth == 'o': q = np.hypot(x, z - mz); c = mix(c, lin('#c4584f'), .6 * ss(.022, .014, q) * front); c = np.where(((q < .0090) & (base(P) < -.002) & front)[:, None], lin('#6d1f24'), c)
            else: c = mix(c, deep, .85 * ss(.0050, .0018, s.line(P)) * front)
            return paint(P, c, s) if paint else c
        B = [(-.17, -.17, -.20), (.17, .17, .18)]; s.put('face', f, B, vox, M_skin(), col)
        if wide:
            tz = lambda P: yT(P[..., 0]) - .0095
            if teeth: s.put('teeth', lambda P: smax(smax(np.abs(base(P) + .0080) - .0036, pat(P) - .0025, .002), smax(tz(P) - P[..., 2], P[..., 1] + .06, .001), .0025), [(-.06, -.15, mz - .05), (.06, -.05, mz + .04)], .0014, mat('teeth', '#f8f3ea', rough=.18, sss=.1, coat=.3))
            s.put('tongue', lambda P: smax(ell((0, -.088, mz - mh * .98), (mw * .66, .030, mh * .46))(P), pat(P) - .004, .002), [(-.06, -.15, mz - .07), (.06, -.04, mz + .02)], .0016, mat('tongue', '#d96a68', rough=.3, sss=.2))
        dark = lin('#2c1a16'); ir = lin(eye)
        for i, (c, r, Q) in enumerate(E):                       # a glossy eye: big iris, light from below, two sparkles
            v, t, n, q = ball(c, r, Q); gx, gz = gaze; u, w = q[:, 0] - gx, q[:, 2] - gz; d = np.hypot(u / .70, w / .72); a = q[:, 1] < 0; cc = np.tile(lin('#fbf6ef'), (len(v), 1)); cc = mix(cc, lin('#b7a49a'), .55 * ss(.45, 1.0, q[:, 2]))
            I = mix(np.tile(ir * .55, (len(v), 1)), np.minimum(ir * 2.1 + .015, 1), ss(.30, -.75, w)); I = mix(I, ir * .35, .35 * ss(.4, 1, np.sin(np.arctan2(w, u) * 26) * .5 + .5) * ss(.45, .8, d)); I = mix(I, dark * .7, ss(.80, .97, d)); I = mix(I, dark * .25, ss(.55, .47, d)); k = ss(1.03, .97, d) * a; cc = mix(cc, I, k)
            for (sx, sz, sr, st) in ((-.24, .30, .165, 1), (.24, -.34, .085, .8)): cc = mix(cc, A(1, 1, 1) * 1.0, st * ss(sr, sr * .72, np.hypot(u - sx, w - sz)) * a)
            raw('eye', s.world(v), t, mat('eye', None, rough=.10, coat=1.0, spec=.6), cc, n @ R.T)
            sg = 2 * i - 1; X = np.linspace(-.97, .985, 15); Zz = zc(X) - .07 * X * sg - .02; yy = -np.sqrt(np.maximum(.004, 1 - X * X - Zz * Zz)); e = np.stack([X, yy, Zz], -1); e = e / np.linalg.norm(e, axis=1, keepdims=True); P = (e * (r + .0034)) @ Q.T + c; o_ = X * sg
            rr = .0013 + (.0032 if lash else .0019) * ss(-1.0, .55, o_); L = tube(P, rr, 3)
            if lash:
                for tt, l in ((.985, .016), (.80, .015), (.60, .011)): j = int(np.abs(X * sg - tt).argmin()); p = P[j]; L = uni(L, (cap(p, p + A(sg * l * .90, -.003, l * (.30 + .9 * (1 - tt))), .0028, .0007), .002))
            s.put('lash', L, [c - .06, c + .06], .0011, mat('lash', '#33201b', rough=.5))
            bx = np.array([.020, .046, .076]); bz = np.array([.0710, .0765, .0650]) + brow + np.array([-1, 0, 1]) * browtilt; Bp = np.stack([sg * bx, surf(sg * bx, bz) - .0012, bz], -1); s.put('brow', tube(Bp, [.0028, .0041, .0018], 6), [Bp.min(0) - .012, Bp.max(0) + .012], .0013, mat('brow' + hair, lin(hair) * .62, rough=.6))
    def world(s, v): return v @ s.R.T + s.o
    def put(s, name, f, B, vox, m, col=None):
        ob = mesh(name, f, B[0], B[1], vox, m, col); s.place(ob); return ob
    def place(s, ob):
        from mathutils import Matrix
        ob.matrix_world = Matrix([[*s.R[i], s.o[i]] for i in range(3)] + [[0, 0, 0, 1]])

def strands(name, P, rad, m):
    """P: strands × points × 3 → Blender hair"""
    n, k, _ = P.shape; h = bpy.data.hair_curves.new(name); h.add_curves([k] * n); h.position_data.foreach_set('vector', P.astype(np.float32).ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.broadcast_to(rad, (n, k)).astype(np.float32).ravel()); h.materials.append(m); o = bpy.data.objects.new(name, h); bpy.context.collection.objects.link(o); return o

def groom(head, name, m, mask, flow, length, lift=lambda p: .012, seed=1, guides=420, kids=70, spread=.012, steps=16, grav=.0, curl=0, curlf=3, clump=.86, rad=.00055, wild=.10, body=None, scale=1.0, tip=.12, clumppow=.8, free=-9, maxd=9):
    """combed hair: guides follow a flow over the head, many thin hairs gather round each guide.  All rules get points in the head's space."""
    g = np.random.default_rng(seed); f = head.base; q = norm(g.normal(size=(guides * 14, 3))); p = q * .16 + A(0, .012, .02)
    for _ in range(6): d = f(p); p = p - grad(f, p) * d[:, None]
    p = p[mask(p)]; keep = [0]                                                     # evenly spread roots (farthest first)
    D = np.linalg.norm(p - p[0], axis=1)
    for _ in range(min(guides, len(p)) - 1): i = int(D.argmax()); keep.append(i); D = np.minimum(D, np.linalg.norm(p - p[i], axis=1))
    r = p[keep]; n = len(r); L = np.array([length(x) for x in r]) * g.uniform(.90, 1.08, n); H = np.array([lift(x) for x in r]) * g.uniform(.75, 1.2, n); st = L / (steps - 1); W = g.normal(size=(n, 3)) * wild; path = [r]; v = norm(grad(f, r)) * .8 + flow(r, 0) * .6; root = r
    for i in range(1, steps):
        t = i / (steps - 1); p = path[-1]; nn = norm(grad(f, p)); d = f(p); want = H * np.sin(min(1, t * 2.2 + .25) * PI / 2); F = flow(p, t); F = F - nn * np.clip((F * nn).sum(-1), None, 0)[:, None] * (d < .03)[:, None]; v = norm(.45 * v + .55 * norm(F + W * (1 - t * .3)) + nn * (np.clip((want - d) * 45, -1.2, 1.5) * np.where((p[:, 2] < free) & (d > want), 0, 1))[:, None] * (d < .05)[:, None] + A(0, 0, -1) * grav * t); q = p + v * st[:, None]
        if body is not None: b = body(q); q = q + grad(body, q) * np.clip(.006 - b, 0, .03)[:, None]
        path.append(q)
    G = np.stack(path, 1); G = G[f(G.reshape(-1, 3)).reshape(G.shape[:2]).max(1) < maxd]; r = G[:, 0]; n = len(r); k = kids; of = g.normal(size=(n, k, 3)); nr = norm(grad(f, r)); of -= (of * nr[:, None]).sum(-1, keepdims=True) * nr[:, None]; of = of / np.maximum(1, np.linalg.norm(of, axis=-1, keepdims=True) / 1.5) * spread
    R = (r[:, None] + of).reshape(-1, 3)
    for _ in range(4): R = R - grad(f, R) * f(R)[:, None]
    of = R.reshape(n, k, 3) - r[:, None]; t = np.linspace(0, 1, steps); c = (1 - clump * t ** clumppow)[None, None, :, None]; S = G[:, None] + of[:, :, None] * c; S = S + g.normal(size=(n, k, 1, 3)) * .0016 * t[None, None, :, None] ** 1.3
    if curl:
        ph = g.uniform(0, 2 * PI, (n, 1, 1)) + g.normal(size=(n, k, 1)) * .25; a = ph + t[None, None] * curlf * 2 * PI; ax = norm(np.gradient(G, axis=1))[:, None]; e1 = norm(np.cross(ax, A(.3, .2, .9))); e2 = np.cross(ax, e1); S = S + (e1 * np.cos(a)[..., None] + e2 * np.sin(a)[..., None]) * curl * ss(0, .25, t)[None, None, :, None]
    ln = g.uniform(.86, 1, (n, k, 1, 1)); S = S.reshape(n * k, steps, 3); w = rad * scale * (1 - (1 - tip) * t ** 2.2); ob = strands(name, S, w[None], m); head.place(ob); return ob

# ---------------------------------------------------------------- hands
def frame(d, n, side):
    """columns: along the fingers, towards the thumb, out of the palm"""
    d = norm(A(*d)); n = A(*n); n = norm(n - d * (n @ d)); t = np.cross(d, n) * (1 if side == 'R' else -1); return np.stack([d, t, n], 1)
HANDS = {
    'rest':  dict(curl=[(16, 20, 14), (18, 22, 16), (20, 24, 18), (24, 26, 20)], spread=5, thumb=((.62, .70, .20), (.86, .28, .28))),
    'open':  dict(curl=[(4, 8, 6), (2, 6, 5), (4, 8, 6), (8, 10, 8)], spread=11, thumb=((.55, .80, .10), (.80, .55, .10))),
    'fist':  dict(curl=[(72, 88, 48), (74, 90, 50), (76, 90, 50), (78, 88, 48)], spread=0, thumb=((.62, .30, .72), (.38, -.62, .60))),
    'grip':  dict(curl=[(40, 56, 36), (42, 58, 38), (44, 60, 40), (48, 60, 40)], spread=2, thumb=((.42, .52, .74), (.55, -.30, .72))),
    'pinch': dict(curl=[(38, 30, 16), (36, 28, 16), (36, 28, 16), (38, 30, 18)], spread=3, thumb=((.62, .40, .66), (.86, .02, .30))),
    'soft':  dict(curl=[(26, 34, 22), (32, 40, 26), (38, 44, 28), (44, 46, 30)], spread=4, thumb=((.66, .58, .36), (.82, .10, .42))),
}
def hand(w, F, kind='rest', size=1.16, g=0., arm=None, k=.008):
    h = dict(HANDS[kind]) if isinstance(kind, str) else dict(kind); z = size; w = A(*w); W = lambda *q: F @ (A(*q) * z) + w
    L = [rbox(W(.030, 0, 0), A(.031, .0265, .0135) * z + g, .0125 * z, F), (ell(W(.018, .016, .005), A(.024, .015, .0125) * z + g, F), .012 * z), (ell(W(.022, -.016, .004), A(.024, .013, .0110) * z + g, F), .010 * z), (cap(W(-.012, 0, 0), W(.012, 0, 0), .0165 * z + g, .0185 * z + g), .016 * z)]
    for i, (b, ln) in enumerate(((.0198, .046), (.0066, .051), (-.0066, .048), (-.0195, .038))):
        p = [W(.050, b * .96, 0), W(.0585, b, 0)]; a = 0; sp = np.radians(h['spread'] * (1.5 - i)); q = A(.0585, b, 0)
        for c, m in zip(h['curl'][i], (.42, .31, .27)): a += np.radians(c); q = q + A(np.cos(a) * np.cos(sp), np.sin(sp) * np.cos(a), np.sin(a)) * ln * m; p.append(W(*q))
        r = np.array([.0098, .0098, .0092, .0088, .0080]) * z + g; f = cap(p[0], p[1], r[0], r[1])
        for j in range(1, 4): f = (lambda f, c: lambda P: smin(f(P), c(P), .003))(f, cap(p[j], p[j + 1], r[j], r[j + 1]))
        L.append((f, .0045))
    a, b = (norm(A(*v)) for v in h['thumb']); q0 = A(.012, .019, .004); q1 = q0 + a * .032; q2 = q1 + b * .026 * h.get('tl', 1); L += [((lambda c1, c2: lambda P: smin(c1(P), c2(P), .004))(cap(W(*q0), W(*q1), .0125 * z + g, .0106 * z + g), cap(W(*q1), W(*q2), .0106 * z + g, .0090 * z + g)), .009)]
    return uni(*L)
def ik(s, w, l1, l2, pole):
    s, w = A(*s), A(*w); v = w - s; d = np.linalg.norm(v); L = min(d, (l1 + l2) * .998); u = v / d; a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - a * a)); p = A(*pole); p = norm(p - u * (p @ u)); return s + u * a + p * h, s + u * L
