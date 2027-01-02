"""Party things: paper garlands, letter banner, balloons, gifts, bows, box of decorations, set table."""
import math
import bpy
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *

R = np.random.default_rng


# ------------------------------------------------------------------ materials
@M.cached
def printed(name, col, col2='#fff1d8', kind='dot', sc=.045):
    """craft paper with a printed pattern (UV in metres)"""
    s = M.N(name); v = s.uv(); x, y, _ = s.sep(v); f = s.noise(s.map(s.obj(), (160,) * 3), 1, 4, .7); n = s.noise(s.obj(), 9, 3)
    if kind == 'dot':
        m = s.map(v, (1 / sc, 1 / sc, 0), (0, 0, math.pi / 4)); fx, fy, _ = s.sep(m); a = s.math('SUBTRACT', s.math('FRACT', fx), .5); b = s.math('SUBTRACT', s.math('FRACT', fy), .5); d = s.math('SQRT', s.math('ADD', s.math('MULTIPLY', a, a), s.math('MULTIPLY', b, b))); k = s.rng(d, .25, .21)
    elif kind == 'stripe': k = s.rng(s.math('ABSOLUTE', s.math('SUBTRACT', s.math('FRACT', s.math('DIVIDE', s.math('ADD', x, y), sc)), .5)), .17, .15)
    else:
        a = s.rng(s.math('ABSOLUTE', s.math('SUBTRACT', s.math('FRACT', s.math('DIVIDE', x, sc)), .5)), .26, .24); b = s.rng(s.math('ABSOLUTE', s.math('SUBTRACT', s.math('FRACT', s.math('DIVIDE', y, sc)), .5)), .26, .24); k = s.math('MULTIPLY', s.math('ADD', a, b), .5)
    c = s.mix(s.rng(n, .3, .7), M.lin(col, .94), M.lin(col, 1.06)); c = s.mix(s.math('MULTIPLY', k, .92), c, col2); nb = s.bump(f, .22, .0005); return s.done(s.mixs(.22, s.pbr(c, .8, nb, spec=.3), s.transl(c, nb)))


@M.cached
def latex(name, col):
    """balloon skin: deep colour, thin and lighter at the edge, shining"""
    s = M.N(name); e = s.facing(.5); n = s.noise(s.obj(), 3, 2); c = s.mix(s.rng(n, .3, .7), M.lin(col, .92), M.lin(col, 1.06)); c2 = s.mix(s.math('POWER', e, 1.6), c, M.lin(col, 1.55)); return s.done(s.mixs(.30, s.pbr(c2, .22, coat=.7, coat_r=.05, spec=.5), s.transl(M.lin(col, 1.5))))


@M.cached
def satin(name, col):
    """ribbon: silky, stretched highlights"""
    s = M.N(name); v = s.uv(); w = s.noise(s.map(v, (40, 2500, 1)), 1, 1); e = s.facing(.4); c = s.mix(s.rng(w, .3, .7), M.lin(col, .9), M.lin(col, 1.08)); c = s.mix(s.math('MULTIPLY', e, .4), c, M.lin(col, 1.8)); return s.done(s.pbr(c, .32, s.bump(w, .15, .0003), sheen=.4, sheen_r=.3, coat=.15, coat_r=.3, spec=.5))


@M.cached
def cardboard(name):
    s = M.N(name); v = s.uv(); f = s.wave(s.map(v, (1, 1, 1)), 60, .6, 2, 'X', 4); n = s.noise(s.obj(), 7, 4); fi = s.noise(s.map(v, (60, 500, 1)), 1, 3); c = s.mix(s.rng(n, .3, .7), '#a97a4c', '#c79a68'); c = s.mix(s.math('MULTIPLY', f, .10), c, '#8d6238'); c = s.mix(s.math('MULTIPLY', s.rng(fi, .5, .8), .3), c, '#dcb98a'); return s.done(s.pbr(c, .88, s.bump(f, .18, .001), spec=.2))


# ------------------------------------------------------------------ flat things with an outline
def star_outline(R0, k=5, inner=.5, rnd=.12, n=10):
    p = np.array([(math.sin(i * math.pi / k) * R0 * (1 if i % 2 == 0 else inner), math.cos(i * math.pi / k) * R0 * (1 if i % 2 == 0 else inner)) for i in range(2 * k)]); return round_poly(p, R0 * rnd, n)


def round_poly(p, r, n=4):
    """polygon with rounded corners"""
    p = np.asarray(p, float); m = len(p); out = []
    for i in range(m):
        a, b, c = p[i - 1], p[i], p[(i + 1) % m]; u = (a - b) / np.linalg.norm(a - b); v = (c - b) / np.linalg.norm(c - b); d = min(r, .45 * np.linalg.norm(a - b), .45 * np.linalg.norm(c - b)); s, e = b + u * d, b + v * d
        for t in np.linspace(0, 1, n): out.append((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e)
    return np.array(out)


def folded_star(R0=.05, h=.014, k=5, inner=.42):
    """paper star with ridges, both sides"""
    p = [(math.sin(i * math.pi / k) * R0 * (1 if i % 2 == 0 else inner), math.cos(i * math.pi / k) * R0 * (1 if i % 2 == 0 else inner), 0) for i in range(2 * k)]; out = []
    for sg in (1, -1):
        for i in range(2 * k):
            a, b = np.array(p[i]), np.array(p[(i + 1) % (2 * k)]); c = np.array([0, 0, h * sg]); tri = [a, c, b] if sg > 0 else [a, b, c]; out.append(Part(np.array(tri), [(np.array([[0, 1, 2]]), np.array([[q[:2] for q in tri]]))]))
    return join(out)


def heart_outline(s=.05, n=48):
    t = np.linspace(0, TAU, n, endpoint=False); return np.stack([np.sin(t) ** 3, (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16], -1) * s


def text_part(txt, size, depth, bevel=.0012):
    """letters with rounded edges as a Part, centred, in XY"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = size; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 1; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 5
    import os
    c.font = bpy.data.fonts.load(FONT if os.path.exists(FONT) else FONT_FALL, check_existing=True); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); V = np.array([v.co for v in me.vertices]); F = []
    by = {}
    for p in me.polygons: by.setdefault(len(p.vertices), []).append(list(p.vertices))
    for k, f in by.items():
        f = np.array(f)
        if k > 4: continue
        F.append((f, V[f][..., :2])); 
    lo, hi = V.min(0), V.max(0); V[:, 0] -= (lo[0] + hi[0]) / 2; bpy.data.meshes.remove(me); return Part(V, F)


# ------------------------------------------------------------------ garlands
def _frame_at(Q, i, back=(0, -1, 0)):
    """matrix at a point of a hanging line: x along the line, y up, z to the viewer"""
    t = Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]; t /= np.linalg.norm(t); up = np.array([0, 0, 1.]); up = up - t * np.dot(up, t); up /= np.linalg.norm(up); z = np.cross(t, up); m = np.eye(4); m[:3, 0] = t; m[:3, 1] = up; m[:3, 2] = z; m[:3, 3] = Q[i]; return m


def garland(name, p0, p1, sag=.25, kind='bunting', parent=None, seed=0, size=1.0, cols=None):
    """paper garland between two points.  kind: bunting | chain | stars | hearts | leaves | fairy | rounds"""
    g = Geo(); r = R(seed); path = catenary(p0, p1, sag, 90); d = np.linalg.norm(np.diff(path, axis=0), axis=1).sum(); cols = cols or ['#b4506a', '#d99a3d', '#3f7f83', '#f2dfc0', '#c8703a', '#a99bc4']; cord = M.cloth('#efe0c6', 300)
    x = path[-1] - path[0]; flip = x[0] < 0 or (abs(x[0]) < 1e-3 and x[1] > 0)
    if flip: path = path[::-1]
    if kind != 'chain': g.add(sweep(path, .0016 if kind != 'fairy' else .0013, 6), cord if kind != 'fairy' else M.paint('#4f6b52', .6))
    if kind == 'bunting':
        w = .155 * size; h = .185 * size; gap = .018 * size; n = int(d / (w + gap)); Q = resample(path, 400); kinds = ('dot', None, 'stripe', None, 'check')
        for k in range(n):
            s0 = (k + .5) / n; i = int(s0 * 399); m = _frame_at(Q, i); u = np.linspace(-1, 1, 11); v = np.linspace(0, 1, 11); U, V = np.meshgrid(u, v, indexing='ij'); dip = (Q[np.clip(((s0 + U[:, 0] * w / 2 / d) * 399).astype(int), 0, 399)] - m[:3, 3]) @ m[:3, 1]
            tw = r.uniform(-.16, .16); cu = r.uniform(.004, .014) * r.choice([-1, 1]); X = U * w / 2 * (1 - V * .965); Y = -V * h + dip[:, None] * (1 - V); Z = .004 + tw * X * V + cu * np.sin(V * 2.6) + .006 * np.sin(U * 3 + k) * V; c = cols[k % len(cols)]; kd = kinds[k % 5]; mt = printed(c, '#fbeed6' if c != '#f2dfc0' else '#b4506a', kd, .040 * size) if kd else M.paper(c)
            p = sheet(np.stack([X, Y, Z], -1)[::-1], .0011, uv=np.stack([X, Y], -1)[::-1]); g.add(p.mat(m), mt)
            fl = sheet(np.stack([X[:, :3] * 1.0, dip[:, None] - .016 * size * np.linspace(0, 1, 3)[None], np.full((11, 3), .0056) + .002 * np.linspace(0, 1, 3)[None]], -1)[::-1], .0011); g.add(fl.mat(m), M.paper(c))
    elif kind == 'chain':
        rr = .034 * size; w = .021 * size; st = rr * 1.52; n = int(d / st); Q = resample(path, n)
        for k in range(n):
            m = _frame_at(Q, k); a = np.linspace(0, TAU, 24, endpoint=False); e = 1 + r.uniform(-.06, .06); ring = np.stack([np.cos(a) * rr * e, np.sin(a) * rr / e, 0 * a], -1); p = sweep(ring, 1, sec=[(.0008, w / 2), (0, w / 2 + .0003), (-.0008, w / 2), (-.0008, -w / 2), (0, -w / 2 - .0003), (.0008, -w / 2)], closed=True, up=(1, 0, 0)); rotx = (k % 2) * math.pi / 2 + r.uniform(-.25, .25); g.add(p.tf(r=(rotx, 0, 0)).mat(m), M.paper(cols[k % len(cols)]))
    elif kind in ('stars', 'hearts', 'rounds'):
        n = int(d / (.20 * size)); Q = resample(path, 400)
        for k in range(n):
            i = int((k + .5) / n * 399); m = np.eye(4); m0 = _frame_at(Q, i); m[:3, 0] = m0[:3, 0] * [1, 1, 0]; m[:3, 0] /= np.linalg.norm(m[:3, 0]); m[:3, 1] = (0, 0, 1); m[:3, 2] = np.cross(m[:3, 0], m[:3, 1]); m[:3, 3] = Q[i]; L = (.03, .085, .05, .11)[k % 4] * size; c = cols[k % len(cols)]; ry = r.uniform(-.5, .5); g.add(sweep([(0, 0, 0), (0, -L, 0)], .0008, 5).mat(m), cord)
            if kind == 'stars': g.add(folded_star(.052 * size, .013 * size).tf(r=(0, ry, r.uniform(-.15, .15)), loc=(0, -L - .045 * size, 0)).mat(m), M.paper(c))
            elif kind == 'hearts': g.add(prism(heart_outline(.045 * size), .0016, .0005, 1, .004).tf(r=(0, ry, 0), loc=(0, -L - .03 * size, 0)).mat(m), M.paper(c))
            else: p, _ = rosette(.055 * size, c, cols[(k + 2) % len(cols)], seed=k); [g.add(q.tf(r=(0, ry, 0), loc=(0, -L - .05 * size, 0)).mat(m), mm) for q, mm in p]
    elif kind == 'leaves':
        n = int(d / (.085 * size)); Q = resample(path, 400); lc = ['#c8703a', '#d99a3d', '#b5533f', '#b98a3a', '#8f8a4a']
        for k in range(n):
            i = int((k + .5) / n * 399); g.add(maple(.062 * size * r.uniform(.8, 1.15), seed=k).tf(r=(r.uniform(-.4, .4), r.uniform(-.5, .5), math.pi + r.uniform(-.5, .5))).mat(_frame_at(Q, i)), M.paper(lc[r.integers(5)], .35))
    elif kind == 'fairy':
        n = int(d / (.13 * size)); Q = resample(path, 400)
        for k in range(n):
            i = int((k + .5) / n * 399); p = Q[i]; L = r.uniform(.016, .034); a = r.uniform(0, TAU); e = p + [math.cos(a) * .010, math.sin(a) * .010, -L]; g.add(sweep([p, (p + e) / 2 + [.003, 0, 0], e], .0011, 5), M.paint('#4f6b52', .6)); g.add(lathe([(0, -.030), (.0065, -.025), (.0088, -.016), (.0072, -.005), (.0045, 0), (0, 0)], 12, smooth=12).tf(loc=e), M.glow('#ffd390', 9.0)); g.add(lathe([(.0050, -.003), (.0052, .006), (0, .008)], 10).tf(loc=e), M.paint('#4f6b52', .6))
    return g.obj(name, parent)


def maple(s=.06, seed=0, t=.0009):
    """five-lobed leaf cut from paper, folded along the veins, stem up at +Y... base at the origin"""
    lob = [(-2.45, .50), (-2.05, .30), (-1.62, .78), (-1.20, .42), (-.95, .66), (-.62, .50), (-.38, .86), (-.18, .82), (0, 1.12), (.18, .82), (.38, .86), (.62, .50), (.95, .66), (1.20, .42), (1.62, .78), (2.05, .30), (2.45, .50)]; A = np.array([a for a, _ in lob]); L = np.array([l for _, l in lob]); k = np.linspace(0, 1, 5); G = np.zeros((len(A), 5, 3))
    for j, kk in enumerate(k): G[:, j, 0] = np.sin(A) * L * s * kk; G[:, j, 1] = np.cos(A) * L * s * kk + .28 * s; G[:, j, 2] = (.10 * np.cos(A * 3.9) * kk + .16 * kk * kk * np.sin(A * 1.3 + seed)) * s
    p = sheet(G, t); st = sweep([(0, .30 * s, 0), (.03 * s, -.1 * s, .01 * s), (0, -.38 * s, 0)], .016 * s + .0004, 5); return join([p, st])


def rosette(R0=.11, c1='#b4506a', c2='#f2dfc0', folds=22, seed=0):
    """pleated paper fan wheel with a round button; list of (Part, material)"""
    n = folds * 2; a = np.linspace(0, TAU, n, endpoint=False); k = np.array([.16, .55, 1.0]); G = np.zeros((3, n, 3)); z = np.where(np.arange(n) % 2 == 0, 1, -1)
    for j, kk in enumerate(k): G[j, :, 0] = np.cos(a) * R0 * kk; G[j, :, 1] = np.sin(a) * R0 * kk; G[j, :, 2] = z * R0 * .075 * (.5 + .5 * kk) + .012 * (1 - kk)
    out = []
    for q in range(n):       # every pleat its own flat face, so that the folds stay crisp
        b = (q + 1) % n; out.append(grid(np.stack([G[:, q], G[:, b]], 1)))
    wheel = join(out); inner = wheel.copy().tf(sc=(.58, .58, .8), loc=(0, 0, R0 * .10)); t = np.linspace(0, TAU, 32, endpoint=False); but = prism(np.stack([np.cos(t), np.sin(t)], -1) * R0 * .20, .004, .0015, 2, .002).tf(loc=(0, 0, R0 * .22)); return [(wheel, M.paper(c1)), (inner, M.paper(c2)), (but, M.paper(c1))], None


def rosettes(name, parent, items):
    """items: (x, z, R, c1, c2) on a wall facing -Y at y=0"""
    g = Geo()
    for i, (x, z, r0, c1, c2) in enumerate(items):
        for p, m in rosette(r0, c1, c2, seed=i)[0]: g.add(p.tf(r=(math.pi / 2, 0, 0), loc=(x, -.012 - .006 * (i % 3), z)), m)
    return g.obj(name, parent)


def banner(name, p0, p1, sag=.12, text='HAPPY BIRTHDAY, MUM!', parent=None, size=1.0):
    """letter cards with cut-out letters on a string"""
    g = Geo(); path = catenary(p0, p1, sag, 90); Q = resample(path, 800); d = np.linalg.norm(np.diff(path, axis=0), axis=1).sum(); g.add(sweep(path, .0019, 6), M.cloth('#efe0c6', 300)); cells = []; x = 0; cw = .148 * size; gap = .010 * size
    for ch in text:
        if ch == ' ': cells.append(None); x += cw * .62
        elif ch in ',!': cells[-1] = cells[-1] + ch
        else: cells.append(ch); x += cw + gap
    W = sum((cw * .55) if c is None else (cw * (1.28 if len(c) > 1 else 1) + gap) for c in cells); s = (d - W) / 2; cols = ['#a8475f', '#c98a33', '#3b767b', '#c06a38', '#7d6a9c']; r = R(3); k = 0; h = .205 * size
    for c in cells:
        w = cw * .55 if c is None else cw * (1.28 if len(c) > 1 else 1); i = int(np.clip((s + w / 2) / d, 0, 1) * 799); m = _frame_at(Q, i); tilt = r.uniform(-.045, .045)
        if c is None: g.add(folded_star(.034 * size, .009).tf(loc=(0, -.075 * size, .004)).mat(m), M.paper('#e6b65c'))
        else:
            O = round_poly([(-w / 2, 0), (w / 2, 0), (w / 2, -h), (0, -h + .030 * size), (-w / 2, -h)], .008 * size, 4); A = O + [0, .004]; col = cols[k % 5]; u = np.linspace(-.5, .5, 9); bend = r.uniform(.05, .12)
            def put(p, z, mt, bb=bend):
                p.V[:, 2] += z + bb * (p.V[:, 0] ** 2) / w - .0; g.add(p.tf(r=(0, 0, tilt)).mat(m), mt)
            O2 = round_poly([(-w / 2 + .007, -.007), (w / 2 - .007, -.007), (w / 2 - .007, -h + .010), (0, -h + .038 * size), (-w / 2 + .007, -h + .010)], .006 * size, 4)
            put(prism(subdiv(A), .0016, .0005, 1), .004, M.paper('#f6e8cf', .12)); put(prism(subdiv(O2), .0014, .0004, 1), .0055, M.paper(col, .12)); put(text_part(c, .150 * size, .003, .0007).tf(loc=(0, -h * .455, 0)), .0085, M.paper('#fff4df', 0))
            for xx in (-w * .32, w * .32): p = ring_hole(.0052 * size).tf(loc=(xx, -.012 * size, 0)); put(p, .0070, M.metal(C['brass'], .35))
            k += 1
        s += w + gap
    return g.obj(name, parent)


def ring_hole(r0): a = np.linspace(0, TAU, 16, endpoint=False); return sweep(np.stack([np.cos(a) * r0, np.sin(a) * r0, 0 * a], -1), .0011, 6, closed=True)


def subdiv(O, step=.012):
    """more points on long straight edges, so that a card can bend"""
    out = []
    for i in range(len(O)):
        a, b = O[i], O[(i + 1) % len(O)]; n = max(1, int(np.linalg.norm(b - a) / step)); out += [a + (b - a) * k / n for k in range(n)]
    return np.array(out)


# ------------------------------------------------------------------ balloons
def balloon(name, loc, col='#b4506a', parent=None, s=1.0, string=.9, seed=0, to=None):
    """loc = middle of the balloon; string hangs down (length) or runs to the point `to` (room coordinates)"""
    o = empty(name, loc, parent=parent); g = Geo(); r = R(seed); pr = spline([(0, -.178), (.012, -.170), (.050, -.135), (.105, -.060), (.130, .020), (.118, .100), (.066, .150), (0, .165)], 40); pr[:, 0] = np.maximum(pr[:, 0], 0); pr[0, 0] = pr[-1, 0] = 0; b = lathe(pr, 48).tf(sc=s * np.array([1, 1, r.uniform(.96, 1.05)])); mt = latex(C.get(col, col)); g.add(b, mt)
    g.add(lathe([(.0035, .004), (.005, -.002), (.0045, -.006), (.011, -.014), (.012, -.0155), (.010, -.016), (.003, -.008), (0, -.008)], 18).tf(loc=(0, 0, -.172 * s), sc=s), mt); a = np.array([0, 0, -.180 * s])
    if to is not None: e = np.asarray(to, float) - np.asarray(loc, float); L = np.linalg.norm(e - a); pts = spline([a, a * .75 + e * .25 + [.03, .02, -.04 * L], a * .4 + e * .6 + [-.03, .01, -.06 * L], e], 30)
    else: z = np.linspace(0, 1, 30); q = r.uniform(0, 6); pts = a + np.stack([.030 * np.sin(z * 7 + q) * z, .030 * np.cos(z * 5 + q) * z, -string * z], -1)
    g.add(sweep(pts, .0012, 5), M.cloth('#efe0c6', 300)); g.obj(name + '_b', o, r=(r.uniform(-.08, .08), r.uniform(-.08, .08), r.uniform(0, 6)) if to is None else (0, 0, 0)); return o


# ------------------------------------------------------------------ ribbons and gifts
def bow(g, loc, s=.05, col='#d99a3d', a=0.0, tails=True, n=(0, 0, 1)):
    """two full loops, a knot, two tails cut with a notch"""
    mt = satin(col); w = s * .42
    def rib(pts, ww, tw=None):
        p = spline(pts, 30); T, N_, B = frames(p, up=(0, 0, 1)); side = np.cross(T, [0, 0, 1.]); side = np.where(np.linalg.norm(side, axis=1, keepdims=True) > .2, side, B); side /= np.linalg.norm(side, axis=1, keepdims=True); side = np.array([0, 1., 0])[None] * np.ones_like(p); ww = np.broadcast_to(ww, 30); v = np.linspace(-1, 1, 7); G = p[:, None] + side[:, None] * (ww[:, None] * v[None] / 2)[..., None]; G[..., 2] += .05 * s * np.cos(v * 2.2)[None] * (ww[:, None] / w); return sheet(G, .0009)
    for sg in (-1, 1):
        ww = w * (.38 + .62 * np.sin(np.linspace(0, math.pi, 30)) ** .6); g.add(rib([(0, 0, .12 * s), (sg * .55 * s, 0, .62 * s), (sg * 1.15 * s, 0, .58 * s), (sg * 1.22 * s, 0, .22 * s), (sg * .7 * s, 0, .05 * s), (0, 0, .10 * s)], ww).tf(r=(0, 0, a + sg * .12), loc=loc), mt)
        if tails: ww = w * np.linspace(.45, .95, 30); p = rib([(0, 0, .10 * s), (sg * .5 * s, 0, .16 * s), (sg * 1.0 * s, 0, .03 * s), (sg * 1.55 * s, 0, .07 * s)], ww); g.add(p.tf(r=(0, 0, a + sg * .55 + (math.pi if 0 else 0)), loc=loc), mt)
    g.add(rbox(.34 * s, w * .78, .34 * s, .13 * s, 3).tf(r=(0, 0, a), loc=(loc[0], loc[1], loc[2] + .20 * s)), mt)


def gift(name, loc, w=.20, d=.16, h=.12, col='#3f7f83', kind='dot', rib='#d99a3d', parent=None, r=0.0, lid=True):
    g = Geo(); mt = printed(col, '#f8ead0', kind, .035) if kind else M.paper(col, 0); wr = .022; rb = satin(rib); g.add(rbox(w, d, h, .004, 2).tf(loc=(0, 0, h / 2)), mt); top = h
    if lid: lh = min(.035, h * .3); g.add(rbox(w + .010, d + .010, lh, .004, 2).tf(loc=(0, 0, h - lh / 2 + .003)), M.paper(col, 0)); top = h + .003; e = .005
    else: e = 0
    for x, y, ww, dd in ((0, 0, wr, d), (0, 0, w, wr)):
        g.add(rbox(ww if ww == wr else w + 2 * e + .0024, dd if dd == wr else d + 2 * e + .0024, top + .0012, .0015, 1).tf(loc=(0, 0, (top + .0012) / 2)), rb)
    bow(g, (0, 0, top + .0015), min(w, d, .2) * .36, rib, .5); return g.obj(name, parent, loc, (0, 0, r))


def deco_box(name='deco_box', parent=None, loc=(0, 0, 0), r=0.0, seed=2):
    """open cardboard box, flaps bent outwards, paper chains, stars and bunting spill out"""
    o = empty(name, loc, (0, 0, r), parent); g = Geo(); W, D, H = .46, .34, .25; mt = cardboard(); t = .004; rr = R(seed)
    for sx, sy, ww, dd in ((0, -1, W, t), (0, 1, W, t), (-1, 0, t, D), (1, 0, t, D)): g.add(rbox(ww, dd, H, .0018, 1, (6, 6, 4)).warp(lambda V: V + .004 * fbm(V, 4, 3)[:, None] * [1, 1, 0]).tf(loc=(sx * W / 2, sy * D / 2, H / 2)), mt)
    g.add(rbox(W, D, t, .0015, 1).tf(loc=(0, 0, t)), mt)
    for k, (ax, L, fw, an) in enumerate((((0, -1), W, .15, 2.25), ((0, 1), W, .15, 1.9), ((-1, 0), D, .15, 2.05), ((1, 0), D, .15, 2.5))):
        u = np.linspace(-.5, .5, 9); v = np.linspace(0, 1, 8); U, V = np.meshgrid(u, v, indexing='ij'); A = np.minimum(1, V * 6) * (an - .4) + .25 * V; out = np.cumsum(np.sin(A), 1) / 8 * fw; up = np.cumsum(np.cos(A), 1) / 8 * fw; X = U * L * (1 - .05 * V); s = np.stack([X, -out, up], -1); g.add(sheet(s, t, uv=np.stack([U * L, V * fw], -1)).tf(r=(0, 0, {(0, -1): 0, (0, 1): math.pi, (-1, 0): -math.pi / 2, (1, 0): math.pi / 2}[ax]), loc=(ax[0] * W / 2, ax[1] * D / 2, H)), mt)
    g.add(rbox(W * .8, .0005, .045, .0002, 1).tf(loc=(0, -D / 2 - .003, H * .5)), M.paper('#e6cf9f', 0)); g.obj(name + '_card', o); cols = ['#b4506a', '#d99a3d', '#3f7f83', '#f2dfc0', '#c8703a', '#a99bc4']; g = Geo()
    for k in range(26):                                                  # a heap of stars, rosettes and balls
        x, y = rr.uniform(-.18, .18), rr.uniform(-.12, .12); z = H * .72 + .06 * (1 - (x / .2) ** 2 - (y / .15) ** 2) + rr.uniform(-.01, .03); R3 = (rr.uniform(-.7, .7), rr.uniform(-.7, .7), rr.uniform(0, 6)); c = cols[k % 6]
        if k % 4 == 3: [g.add(p.tf(r=R3, loc=(x, y, z)), m) for p, m in rosette(rr.uniform(.045, .065), c, cols[(k + 2) % 6])[0]]
        elif k % 4 == 1: g.add(folded_star(rr.uniform(.035, .055)).tf(r=R3, loc=(x, y, z)), M.paper(c))
        elif k % 4 == 2: tinsel_ball(g, (x, y, z), rr.uniform(.026, .038), c)
        else: g.add(prism(heart_outline(.04), .0016, .0005, 1).tf(r=R3, loc=(x, y, z)), M.paper(c))
    g.obj(name + '_heap', o)
    def over(pts, kind, nm, sd):
        P_ = spline(pts, 90); q = Geo(); d = np.linalg.norm(np.diff(P_, axis=0), axis=1).sum(); rrr = .026; n = int(d / (rrr * 1.52)); Q = resample(P_, n)
        for k in range(n): a = np.linspace(0, TAU, 20, endpoint=False); ring = np.stack([np.cos(a) * rrr, np.sin(a) * rrr, 0 * a], -1); p = sweep(ring, 1, sec=[(.0008, .009), (-.0008, .009), (-.0008, -.009), (.0008, -.009)], closed=True, up=(1, 0, 0)); q.add(p.tf(r=((k % 2) * math.pi / 2 + rr.uniform(-.3, .3), 0, 0)).mat(_frame_at(Q, k)), M.paper(cols[(k + sd) % 6]))
        q.obj(nm, o)
    over([(-.10, .02, H * .95), (-.16, -.08, H + .055), (-.19, -.19, H + .060), (-.20, -.235, H * .62), (-.17, -.255, .07), (-.10, -.30, .030), (.02, -.33, .028), (.12, -.30, .028)], 'chain', name + '_chain', 0); return o


def tinsel_ball(g, loc, r0, col):
    """tissue-paper honeycomb ball: thin discs round an axis"""
    n = 22; 
    for k in range(n):
        a = k * TAU / n; t = np.linspace(-math.pi / 2, math.pi / 2, 9); u = np.linspace(.05, 1, 3); G = np.stack([np.stack([uu * np.cos(t) * math.cos(a) * r0, uu * np.cos(t) * math.sin(a) * r0, np.sin(t) * r0], -1) for uu in u]); g.add(grid(G).tf(loc=loc), M.paper(C.get(col, col), .4))


# ------------------------------------------------------------------ decorated living room and the set table
def table_party(parent):
    """plates, cups, glasses, napkins, teapot, bowl of mandarins and sweets; the middle of the table stays free for the pie"""
    a, b, z = TABLE['a'], TABLE['b'], TABLE['z'] + .003; o = empty('table_party', (TABLE['loc'][0], TABLE['loc'][1], z), parent=parent); g = Geo(); r = R(5)
    for i, t in enumerate((-90, -142, -38, 90, 148, 32)):
        an = math.radians(t); c, s = math.cos(an), math.sin(an); x = a * .76 * np.sign(c) * abs(c) ** .85; y = b * .70 * np.sign(s) * abs(s) ** .85; f = an + math.pi / 2; rim = ('teal', 'rose', 'honey')[i % 3]; e = np.array([math.cos(f), math.sin(f)]); inn = np.array([-c, -s]); P.plate(g, .105, 0, (x, y), rim)
        P.napkin(g, (x - inn[0] * .01, y - inn[1] * .01, .010), f, ('rose', 'honey', 'teal')[i % 3], .085); q = np.array([x, y]) + e * .135; P.cutlery(g, (*(q - inn * .09), 0), f + math.pi, 'fork') if 0 else P.cutlery(g, (*(q - inn * .085), .0005), math.atan2(inn[1], inn[0]) - math.pi / 2, ('fork', 'spoon')[i % 2])
        q = np.array([x, y]) - e * .145 + inn * .055
        if i % 2: P.cup(g, (*q, 0), r.uniform(0, 6), rim=rim)
        else: P.tumbler(g, (*q, 0), .031, .088, '#b9473f' if i != 2 else '#d98a35')
    P.teapot(g, (.50, .10, 0), math.radians(200), .95, '#3f7f83'); bowl(g, (-.50, .09, 0)); g.obj('table_set', o); return o


@M.cached
def peel(name, col='#d8792c'):
    s = M.N(name); v = s.voro(s.obj(), 420); n = s.noise(s.obj(), 20, 3); c = s.mix(s.rng(n, .3, .7), M.lin(col, .85), M.lin(col, 1.12)); return s.done(s.pbr(c, .36, s.bump(v, -.35, .0012), sss=.15, sss_s=.01, coat=.2, coat_r=.2))


def bowl(g, loc):
    """footed bowl with mandarins, leaves and wrapped sweets"""
    g.add(lathe([(0, .004), (.045, .004), (.050, 0), (.054, .004), (.044, .014), (.060, .026), (.095, .045), (.120, .072), (.124, .078), (.118, .078), (.092, .054), (.055, .036), (0, .032)], 48, smooth=40).tf(loc=loc), M.ceramic('#f3e2c6')); r = R(8); pts = [(0, 0, .067), (.058, .012, .070), (-.050, .030, .070), (-.012, -.058, .070), (.030, .060, .072), (.008, .004, .115), (-.056, -.030, .071)]
    for k, (x, y, z) in enumerate(pts):
        p = lathe(spline([(0, -.024), (.016, -.024), (.030, -.010), (.0315, .004), (.020, .021), (.006, .0225), (0, .0205)], 18), 24); g.add(p.tf(r=(r.uniform(-.5, .5), r.uniform(-.5, .5), 0), loc=(loc[0] + x, loc[1] + y, loc[2] + z)), peel()); 
        if k in (1, 5, 3): d = (r.uniform(-1, 1), r.uniform(-1, 1), .5); g.add(P.orient(P.leaf_part(.045, .018, .5, .2, .0007), (loc[0] + x, loc[1] + y, loc[2] + z + .022), d), M.foliage('#3f6038', '#6f9450'))


def decor(root):
    """everything for decorated=True; each group is its own part"""
    parts = {}; y1 = ROOM['y1']; cx = WIN['cx']; tx, ty = TABLE['loc']
    parts['banner'] = banner('banner', (cx - 1.62, y1 - .165, 2.47), (cx + 1.62, y1 - .165, 2.47), .07, parent=root, size=1.0)
    G = empty('garlands', parent=root); parts['garlands'] = G
    garland('bunting_left', (-2.97, 1.96, 2.40), (-2.97, -1.7, 2.40), .34, 'bunting', G, 1); garland('bunting_right', (2.97, 1.3, 2.40), (2.97, -1.9, 2.40), .34, 'bunting', G, 2)
    garland('chain_left', (-2.93, .35, 2.44), (tx - .02, ty, 2.53), .20, 'chain', G, 3); garland('chain_right', (2.93, .35, 2.44), (tx + .02, ty, 2.53), .17, 'chain', G, 4)
    garland('stars_cupboard', (CUP['x0'] - .02, y1 - .36, 2.075), (CUP['x1'] + .02, y1 - .36, 2.075), .16, 'stars', G, 5, .8); garland('fairy_window', (cx - 1.16, y1 + .02, 2.10), (cx + 1.16, y1 + .02, 2.10), .12, 'fairy', G, 6)
    W = empty('rosettes', (0, y1, 0), parent=root); parts['rosettes'] = W; rosettes('rosettes_back', W, [(-2.50, 1.98, .15, '#b4506a', '#f2dfc0'), (-2.24, 1.66, .10, '#d99a3d', '#b4506a'), (-2.76, 1.70, .095, '#3f7f83', '#f2dfc0')])
    B = empty('balloons', parent=root); parts['balloons'] = B
    for i, (loc, c, s, to) in enumerate((((-2.72, 1.55, 2.02), '#b4506a', 1.0, (-2.62, 1.50, .75)), ((-2.50, 1.66, 2.26), '#d99a3d', .94, (-2.62, 1.50, .75)), ((-2.36, 1.46, 1.94), '#3f7f83', .98, (-2.62, 1.50, .75)), ((1.28, 1.62, 2.20), '#a99bc4', .9, (1.52, 1.52, .88)), ((1.46, 1.50, 1.98), '#c8703a', .96, (1.52, 1.52, .88)), ((2.78, -.10, 1.98), '#b4506a', .92, (2.80, -.02, .80)), ((2.66, -.26, 2.24), '#e0b65c', .96, (2.80, -.02, .80)))): balloon(f'balloon_{i}', loc, c, B, s, seed=i, to=to)
    F = empty('gifts', parent=root); parts['gifts'] = F; gift('gift_0', (1.72, 1.30, 0), .34, .30, .22, '#3f7f83', 'dot', '#d99a3d', F, .25); gift('gift_1', (1.78, 1.28, .227), .22, .20, .13, '#b4506a', 'stripe', '#f2dfc0', F, -.2); gift('gift_2', (2.18, 1.34, 0), .24, .22, .26, '#d99a3d', 'check', '#a8384f', F, -.35); gift('gift_3', (1.42, 1.02, 0), .20, .16, .10, '#a99bc4', 'dot', '#b4506a', F, .7)
    parts['table_party'] = table_party(root); return parts
