"""Heads, bodies, clothes. Everybody looks at the camera (towards -y), z is up; the head has its own space with the origin in its middle."""
from kit import *
def eye(N, x, y, z, r, iris='#7a4a22', look=(0, 0), lidcol='#777777', lid=.28, rx=0, white=True, low=.12, tilt=6):
    """a glossy ball, an iris, a highlight, an upper and a lower lid that can close"""
    s = 1 if x > 0 else -1; e = Node(N, (x, y, z), (rx, 0, s * 14)); b = Node(e, r=(look[1], 0, look[0] - s * 14 * .8)); a0 = rgb(iris)
    def col(P):
        d = np.arccos(np.clip(-P[:, 1] / np.linalg.norm(P, axis=1), -1, 1)); c = np.where((d < .46)[:, None], rgb('#0b0709'), 0) ; up = np.clip(.62 - P[:, 2] / r * .75, .2, 1.4)[:, None]; ir = a0 * up; c = lerp(np.broadcast_to(rgb('#0b0709'), P.shape), ir, ss(.44, .54, d)); c = lerp(c, np.broadcast_to(a0 * .18, P.shape), ss(.80, .90, d)); return lerp(c, np.broadcast_to(rgb('#fbf4ea') if white else a0 * .1, P.shape), ss(.92, .97, d))
    b.add(sph((0, 0, 0), r), col, 'gloss', r / 14); h = Node(e); h.add(ell((-r * .34, -r * .93, r * .40), (r * .20, r * .07, r * .24), (0, 0, -18)), '#ffffff', 'glow:1.6', r / 16); h.add(sph((r * .30, -r * .96, -r * .34), r * .085), '#ffffff', 'glow:1.0', r / 24)
    R = r * 1.075; tl = Node(e, r=(0, s * tilt, 0)); up = Node(tl); lo = Node(tl); f = both(cut(sph((0, 0, 0), R), sph((0, 0, 0), r * .98)), lambda P: -P[:, 2] + 0 * P[:, 1], r * .10); up.add(f, lidcol, 'skin', r / 14); lo.add(both(cut(sph((0, 0, 0), R * .99), sph((0, 0, 0), r * .98)), lambda P: P[:, 2], r * .08), lidcol, 'skin', r / 14)
    up.add(tor((0, 0, 0), R * .99, r * .055, 2), lambda P: np.broadcast_to(rgb('#1c1214'), P.shape), 'clay', r / 16) if white else None
    def close(v): up.r = (-60 + 82 * v, 0, 0); lo.r = (58 - 30 * v - 60 * low, 0, 0); h.s = 1 if v < .6 else 1e-3
    close(lid); e.close = close; e.ball = b; e.rest = lid; return e
def line(N, pts, r=.0065, col='#2a1a1c', m='clay'): N.add(tube(pts, r if hasattr(r, '__len__') else [r * .55, r, r, r * .55]), col, m, .004)
def snap(f, pts, out=0., start=-.7):
    """moves points along y until they lie on the shape"""
    o = []
    for x, z in pts:
        y = start
        for _ in range(60):
            d = float(f(V((x, y, z)).reshape(1, 3) if 0 else np.array([[x, y, z]], np.float32))[0]); y += d * .8
            if d < .0008: break
        o.append((x, y - out, z))
    return o
def smile(N, f, w=.075, z=-.10, up=.030, r=.0065, col='#2a1a1c', x0=0, n=7, out=.001):
    line(N, snap(f, [(x0 + w * t, z + up * t * t) for t in np.linspace(-1, 1, n)], out), r, col)
class Biped:
    """a plush body on two legs; `o` = colours and sizes; the pose is given by the hands"""
    def __init__(s, at=(0, 0), h=1., fur='#8b8278', belly=None, paw=None, body=None, fl=.032, turn=0, top=None, topm='knit:26', sleeve=1., legs=True, hip=.20, neck=.60, arm=(.17, .17), ar=.044, shoulder=(.165, 0, .53), leg=.052, foot=None, dens=1., pants=None, hem=.27, n=1., cuffs=True, collar=True, trim=None, bellyr=(.13, .17)):
        s.o = dict(locals()); s.root = Node(p=(at[0], at[1], 0), r=(0, 0, turn), sc=h); s.body = Node(s.root, (0, 0, 0)); fc = rgb(fur); bc = rgb(belly or fur); pc = rgb(paw or fur); s.bf = B = body or uni(ell((0, .01, .36), (.205, .175, .20)), ell((0, .0, .52), (.155, .135, .17)), k=.09)
        def col(P): d = np.hypot(P[:, 0] / bellyr[0], (P[:, 2] - .36) / bellyr[1]) + np.where(P[:, 1] > 0, 3, 0); return lerp(np.broadcast_to(bc, P.shape), np.broadcast_to(fc, P.shape), ss(.85, 1.15, d + .12 * noise(P, 18)))
        hide = (lambda P: ((P[:, 2] < hem + .02) & (True if not pants else P[:, 2] < -9)) | (P[:, 2] > .66)) if top else (lambda P: np.ones(len(P)))
        s.body.add(B, col, 'skin', .009, Fur(int(26000 * dens * n * (.5 if top else 1)), fl, .42, (0, .1, -1), hide, clump=.5))
        if top:
            t = grow(B, .024); tc = rgb(top) if isinstance(top, str) else top; F = both(both(t, half(2, .645), .012), lambda P: hem - P[:, 2], .012)
            F = grow(F, lambda P: .004 * noise(P, 9)); s.top = F; s.body.add(F, top, topm, .008); tr = trim or (lambda P: tc * .86) if not callable(tc) else (trim or '#ffffff')
            s.body.add(both(grow(B, .034), lambda P: np.abs(P[:, 2] - hem - .012) - .022, .012), tr, topm, .007)
            if collar: s.body.add(tor((0, .0, .635), .108, .030, 2, 1.15), tr, topm, .007)
        s.head = Node(s.body, (0, -.01, neck))
        lu, lf = arm; s.arm = arm; s.sh = shoulder; s.U, s.F_ = {}, {}
        for q, x in (('L', 1), ('R', -1)):     # L is on the right of the picture: the left hand of somebody who looks at us
            u, f = Node(s.body), Node(s.body); sl = top and sleeve > 0
            uf = uni(sph((0, 0, .0), ar * 1.12), cap((0, 0, 0), (0, 0, -lu), ar * 1.1, ar)); 
            if sl: u.add(grow(uf, .016), top, topm, .007)
            else: u.add(uf, fc, 'skin', .007, Fur(int(4200 * n), fl * .85, .35, (0, 0, -1)))
            hand = uni(cap((0, 0, 0), (0, 0, -lf), ar, ar * .86), ell((0, 0, -lf - .018), (ar * 1.02, ar * .86, ar * 1.05)), k=.03); fing = [cap((ar * a, -.004, -lf - .03), (ar * a * 1.25, -.012, -lf - .068 + abs(a) * .012), ar * .34, ar * .28) for a in (-.62, 0, .62)]; th = cap((-x * ar * .55, -.012, -lf - .004), (-x * ar * 1.20, -.030, -lf - .030), ar * .36, ar * .30); hf = uni(hand, *fing, th, k=.012); s.palm = -lf - .03
            cf = lambda P, a=pc, b=fc: lerp(np.broadcast_to(a, P.shape), np.broadcast_to(b, P.shape), ss(-lf + .02, -lf + .07, P[:, 2]))
            f.add(hf, cf, 'skin', .006, Fur(int(5200 * n), lambda P: fl * (.30 + .55 * ss(-lf - .03, -lf + .06, P[:, 2])), .35, (0, 0, -1), (lambda P: P[:, 2] < -lf * (.86 if sleeve >= 1 else sleeve * .5)) if sl else None))
            if sl:
                c = .80 if sleeve >= 1 else sleeve * .6; f.add(both(grow(cap((0, 0, 0), (0, 0, -lf), ar, ar * .92), .016), lambda P: -lf * c - P[:, 2], .01), top, topm, .007)
                if cuffs: f.add(tor((0, 0, -lf * c), ar * 1.0, .0165, 2, 1.25), tr, topm, .006)
            s.U[q], s.F_[q] = u, f
        s.L = {}
        if legs:
            for q, x in (('L', 1), ('R', -1)):
                l = Node(s.root, (x * .095, 0, hip)); lf_ = uni(cap((0, 0, .03), (0, 0, -.12), leg * 1.25, leg), k=.03); ft = foot or uni(ell((0, -.035, -.155), (.062, .095, .045)), cap((0, 0, -.06), (0, 0, -.14), leg * .95), k=.03); l.add(uni(lf_, ft, k=.03), lambda P: lerp(np.broadcast_to(pc, P.shape), np.broadcast_to(fc, P.shape), ss(-.13, -.07, P[:, 2])), 'skin', .007, Fur(int(5200 * n), fl * .7, .32, (0, -.2, -1), lambda P: P[:, 2] > -.192)); s.L[q] = l
                if pants: l.add(grow(both(lf_, lambda P: -.075 - P[:, 2], .01), .018), pants, 'cloth', .007)
        s.pose()
    def pose(s, L=(.30, -.10, .30), R=(-.30, -.10, .30), eL=(.5, .3, -.6), eR=(-.5, .3, -.6)):
        for q, t, e in (('L', L, eL), ('R', R, eR)): x = 1 if q == 'L' else -1; ik(s.U[q], s.F_[q], (x * s.sh[0], s.sh[1], s.sh[2]), t, *s.arm, e)
    def grip(s, q, r=(0, 0, 0), p=(0, 0, 0)): return Node(s.F_[q], (p[0], p[1], s.palm + p[2]), r)

def many(b, z): return z
def on(F, x, z, start=-.7): return snap(F, [(x, z)], 0, start)[0]
def face(b, F, col, eyes=None, nose=None, mouth=None, n=46000, fl=.032, front=.45, comb=None, lift=.42, m='skin', hole=1.24, clump=.55, r=.0016, curl=0, h=.008, wild=.16, dens=None, start=-.7):
    """the head: shape F, colours, fur that is short on the face and long on the cheeks; eyes = x, z, size, iris, {options}; nose = z, size, colour; mouth = z, half width, up"""
    N = b.head if hasattr(b, 'head') else b; E = []; col = col if callable(col) else mixc(col)
    if eyes: x, z, er, iris, o = (*eyes, {})[:5]; o = dict(o); er *= 1.16; y = on(F, x, z, start)[1] + er * o.pop('deep', .46)
    comb = comb or (lambda P: np.stack([P[:, 0] * 2.2, .9 + 0 * P[:, 0], -.75 + 0 * P[:, 0]], 1))
    def dn(P):
        k = np.ones(len(P)) if dens is None else dens(P)
        if eyes: k = k * ss(er * (hole - .10), er * (hole + .06), np.linalg.norm(np.stack([np.abs(P[:, 0]) - x, P[:, 1] - y, P[:, 2] - z], 1), axis=1))
        return k
    N.add(F, col, m, h, Fur(n, lambda P: fl * (front + (1 - front) * ss(-.20, .0, P[:, 1])) * (1 + .5 * ss(.14, .24, np.abs(P[:, 0])) * ss(.24, .10, P[:, 2])), lift, comb, dn, clump=clump, r=r, curl=curl, wild=wild) if n else None)
    if eyes:
        lc = o.pop('lidcol', None) or col(np.array([[x, y - er, z + er * 1.3]], np.float32))[0] * .72
        for s in (-1, 1): E.append(eye(N, s * x, y, z, er, iris, lidcol=lc, **o))
    if nose: z, q, c = nose; p = on(F, 0, z, start); N.add(ell((0, p[1] - q[1] * .25, z), q), c, 'gloss', .004); N.add(ell((-q[0] * .3, p[1] - q[1] * 1.12, z + q[2] * .45), (q[0] * .28, q[1] * .12, q[2] * .16)), '#ffffff', 'glow:.6', .003)
    if mouth: smile(N, F, mouth[1], mouth[0], mouth[2], out=.003)
    return E
def mouth_open(N, F, z, w, h, start=-.7):
    """an open laughing mouth: a dark cup, a tongue; it is put on the front of the shape"""
    p = on(F, 0, z, start); K = Node(N, (0, p[1] + .012, z)); f = both(ell((0, 0, 0), (w, .034, h)), lambda P: P[:, 2] - h * .10, .008); K.add(f, '#5a1a22', 'gloss', .005); K.add(both(ell((0, -.018, -h * .62), (w * .60, .026, h * .42)), ell((0, 0, 0), (w * .94, .044, h * .97)), .004), '#e2737b', 'gloss', .004); return K
def ear(b, p, r, size, outer, inner, fur=6500, fl=.022, th=.036, deep=.62, h=.006, comb=(0, .3, 1)):
    N = b.head if hasattr(b, 'head') else b; e = Node(N, p, r); a, c = size; f = cut(ell((0, 0, 0), (a, th, c)), ell((0, -th * 1.05, -c * .04), (a * deep, th * .85, c * .70)), .014); o, i = rgb(outer), rgb(inner); e.add(f, lambda P: lerp(np.broadcast_to(i, P.shape), np.broadcast_to(o, P.shape), ss(deep * 1.02, deep * 1.28, np.hypot(P[:, 0] / a, P[:, 2] / c) + (P[:, 1] > .0) * .6)), 'skin', h, Fur(fur, fl, .5, comb, lambda P: .35 + .65 * ss(deep * .8, deep * 1.15, np.hypot(P[:, 0] / a, P[:, 2] / c) + (P[:, 1] > .0))) if fur else None); return e
def tail(par, p, pts, rs, col, n=16000, fl=.05, comb=(.1, .1, 1), h=.009, r=.0016, lift=.5, k=5):
    t = Node(par, p); q = spline(pts, 5); T = chain(q, list(np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(rs)), rs)), .02); t.add(T, col, 'skin', h, Fur(n, fl, lift, comb, r=r)); return t
def mixc(*L):
    """colour by places: base, then (colour, weight function)"""
    base = rgb(L[0]); rest = [(rgb(c), w) for c, w in L[1:]]
    def col(P):
        o = np.broadcast_to(base, P.shape)
        for c, w in rest: o = lerp(o, np.broadcast_to(c, P.shape), np.clip(w(P), 0, 1))
        return o
    return col
def spot(x, z, rx, rz, soft=.16, front=True, nz=.08, sym=True, f=22): return lambda P: ss(1 + soft, 1 - soft, np.hypot(((np.abs(P[:, 0]) if sym else P[:, 0]) - x) / rx, (P[:, 2] - z) / rz) + nz * noise(P, f)) * ((P[:, 1] < .05) if front else 1)
def apron(b, col='#f4ede1', top=.56, w=.16, m='cloth', off=.045, low=.0):
    b.body.add(both(both(cut(grow(b.bf, off), grow(b.bf, off - .012)), lambda P: np.maximum(P[:, 1] + .02, np.abs(P[:, 0]) - w - .30 * np.maximum(0, .44 - P[:, 2])), .006), lambda P: np.maximum(P[:, 2] - top, low - P[:, 2]), .006), col, m, .007)
def held(b, q, p=(0, 0, 0), r=(0, 0, 0)): return b.grip(q, r, p)
def steam(N, x, y, z, n=5, h=.35, r=.030):
    return lambda t: None      # the steam is added to the finished frames: see build.py
    L = [(Node(N), RNG.uniform(-.05, .05), i / n) for i in range(n)]
    for k, *_ in L: k.add(ell((0, 0, 0), (r * 1.1, r, r * 1.35)), '#ffffff', 'steam:.20', .007, nrm=True)
    def go(t):
        for k, dx, ph in L: u = (t + ph) % 1; k.p = (x + dx + .03 * math.sin(6.28 * (u + ph)), y, z + h * u); k.s = max(1e-3, math.sin(math.pi * u) ** .7 * (.6 + .8 * u))
    return go

def shut(N, F, x, z, w=.050, up=-1, r=.0065, col='#2a1a1c', start=-.7, lashes=True):
    """happy closed eyes: an arc on the face"""
    for s in (-1, 1):
        P = snap(F, [(s * x + w * t, z + up * w * .55 * (1 - t * t) * -1 + 0) for t in np.linspace(-1, 1, 7)], .004, start); line(N, P, r, col)
        if lashes: e = P[-1 if s > 0 else 0]; line(N, [e, (e[0] + s * w * .30, e[1] + .006, e[2] + (.012 if up > 0 else -.012))], [r * .8, r * .3], col)

def aim(n, a, b, roll=0):
    """a thing whose length is its own +z goes from a towards b"""
    d = (Vector(b) - Vector(a)).normalized(); n.p = tuple(a); n.M = Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(roll), 4, 'Z')
def hand(b, q, d=0.): return b.F_[q].world() @ Vector((0, 0, b.palm - d))
def blink(E, t, at=.5, w=.05, lid=None): [e.close(.96 if abs(t - at) < w else (e.rest if lid is None else lid)) for e in E]
