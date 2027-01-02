"""Birthday pie, roast chicken, candles, vegetables - the things that must look delicious."""
import math
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes

R = np.random.default_rng
PIE = dict(r=.142, rim=.022, base=.100, h=.036, strips=6, sw=.0195)


# ------------------------------------------------------------------ materials
@M.cached
def crust(name):
    """baked pastry: pale in the hollows, golden on the slopes, toasted on the ridges ('brown' layer), egg-wash shine, sugar"""
    s = M.N(name); b = s.attr('brown'); n = s.noise(s.obj(), 46, 4, .65); n2 = s.noise(s.obj(), 14, 3); k = s.math('ADD', b, s.math('MULTIPLY', s.math('SUBTRACT', n, .5), .55)); k = s.math('ADD', k, s.math('MULTIPLY', s.math('SUBTRACT', n2, .5), .5))
    c = s.ramp(k, [(0, '#f0cd8e'), (.28, '#e5ac5a'), (.52, '#d3863a'), (.74, '#b5602a'), (1, '#7d3b1c')]); bl = s.voro(s.obj(), 210); sp = s.rng(s.noise(s.obj(), 300, 2), .62, .72); c = s.mix(s.math('MULTIPLY', s.rng(bl, .25, .1), .22), c, '#8d4a22')
    sug = s.voro(s.obj(), 520); sg = s.math('MULTIPLY', s.rng(sug, .16, .10), s.rng(s.noise(s.obj(), 60, 2), .5, .62)); c = s.mix(s.math('MULTIPLY', sg, .75), c, '#fff4dc'); nb = s.bump(s.noise(s.obj(), 190, 4, .7), .35, .0011, s.bump(n, .30, .0022, s.bump(sg, .6, .0008)))
    return s.done(s.pbr(c, s.rng(n, .3, .7, .30, .48), nb, coat=.55, coat_r=.16, sss=.10, sss_s=.006, sss_r=(1, .5, .25)))


@M.cached
def berry(name, col='#7d1230', col2='#c22a45'):
    """shiny syrupy berries"""
    s = M.N(name); n = s.noise(s.obj(), 30, 3); e = s.facing(.5); r = s.attr('tone'); c = s.mix(s.rng(s.math('ADD', n, s.math('MULTIPLY', r, .6)), .35, 1.1), M.lin(col), M.lin(col2)); c = s.mix(s.math('MULTIPLY', s.math('POWER', e, 2), .35), c, '#e0506a'); return s.done(s.pbr(c, .12, s.bump(s.noise(s.obj(), 120, 2), .08, .001), coat=1.0, coat_r=.04, sss=.25, sss_s=.008, sss_r=(1, .2, .2), crease=True))


@M.cached
def roastskin(name):
    """crisp chicken skin: honey gold, mahogany on the high spots ('brown'), fine pores, oily gloss"""
    s = M.N(name); b = s.attr('brown'); n = s.noise(s.obj(), 26, 4, .65); n2 = s.noise(s.obj(), 9, 3); k = s.math('ADD', b, s.math('MULTIPLY', s.math('SUBTRACT', n, .5), .60)); k = s.math('ADD', k, s.math('MULTIPLY', s.math('SUBTRACT', n2, .5), .55))
    c = s.ramp(k, [(0, '#e9b766'), (.25, '#d88f38'), (.48, '#bb6621'), (.72, '#8f3f19'), (1, '#552110')]); po = s.voro(s.obj(), 330); h = s.noise(s.obj(), 130, 3); herb = s.math('MULTIPLY', s.rng(s.voro(s.obj(), 150), .13, .09), s.rng(s.noise(s.obj(), 40, 2), .52, .60)); c = s.mix(s.math('MULTIPLY', herb, .8), c, '#4c5a2a')
    nb = s.bump(s.rng(po, .0, .3), .30, .0010, s.bump(h, .50, .0018, s.bump(n, .35, .0035))); return s.done(s.pbr(c, s.rng(n, .3, .7, .32, .55), nb, coat=s.rng(s.noise(s.obj(), 17, 3), .35, .65, .25, .75), coat_r=.20, sss=.12, sss_s=.008, sss_r=(1, .45, .2)))


@M.cached
def potato(name):
    s = M.N(name); n = s.noise(s.obj(), 40, 4, .65); n2 = s.noise(s.obj(), 15, 3); k = s.math('ADD', s.math('MULTIPLY', n, .55), s.math('MULTIPLY', n2, .55)); c = s.ramp(s.rng(k, .36, .76), [(.0, '#f3d68a'), (.35, '#e3ad4d'), (.68, '#b96a25'), (1, '#74391a')]); herb = s.math('MULTIPLY', s.rng(s.voro(s.obj(), 190), .12, .08), s.rng(n2, .5, .6)); c = s.mix(s.math('MULTIPLY', herb, .85), c, '#50602e')
    return s.done(s.pbr(c, .38, s.bump(n, .35, .0025), coat=.4, coat_r=.2, sss=.15, sss_s=.008))


@M.cached
def veg(name, col, col2, rough=.28, sc=30, stretch=1):
    s = M.N(name); n = s.noise(s.map(s.obj(), (1, 1, 1)), sc, 3); ring = s.wave(s.uv(), 60, 3, 2, 'Y', 2); c = s.mix(s.rng(n, .3, .7), M.lin(col), M.lin(col2)); c = s.mix(s.math('MULTIPLY', s.rng(ring, .7, 1), .18 * stretch), c, M.lin(col, .5)); return s.done(s.pbr(c, rough, s.bump(ring, .15 * stretch, .001), coat=.5, coat_r=.12, sss=.2, sss_s=.006))


@M.cached
def tomato(name):
    s = M.N(name); e = s.facing(.4); n = s.noise(s.obj(), 25, 2); c = s.mix(s.rng(n, .3, .7), '#b92a1f', '#d9452c'); return s.done(s.pbr(c, .14, coat=1.0, coat_r=.04, sss=.3, sss_s=.008, sss_r=(1, .25, .15)))


@M.cached
def wax(name, col='#f2e2c6'):
    s = M.N(name); y = s.sep(s.uv())[1]; n = s.noise(s.obj(), 60, 2); c = s.mix(s.rng(n, .3, .7), M.lin(col, .94), M.lin(col, 1.05)); return s.done(s.pbr(c, .35, s.bump(n, .08, .001), coat=.3, coat_r=.2, sss=.4, sss_s=.012, sss_r=(1, .6, .4)))


@M.cached
def flame(name):
    """blue foot, orange edge, pale yellow heart"""
    s = M.N(name); y = s.sep(s.uv())[1]; e = s.facing(.5); k = s.n('ShaderNodeValue'); k.name = k.label = 'power'; k.outputs[0].default_value = 1.0
    c = s.ramp(y, [(0, '#6f86c8'), (.10, '#f0a04a'), (.35, '#ffd98a'), (.75, '#ffc45e'), (1, '#f28a30')]); c = s.mix(s.math('POWER', e, 1.5), c, '#f58a2e'); st = s.math('MULTIPLY', s.math('MULTIPLY', s.rng(y, 0, .25, 1.0, 4.2), s.rng(e, .2, 1, 1, .5)), k.outputs[0]); t = s.n('ShaderNodeBsdfTransparent'); a = s.math('MULTIPLY', s.rng(y, 0, .15, .25, .95), s.rng(e, .7, 1, 1, .2)); return s.done(s.mixs(a, t.outputs[0], s.emit(c, st)))


def set_attr(o, name, val): at = o.data.attributes.new(name, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.asarray(val, np.float32))


def add_attr_parts(g, name, o, fn):
    """fn(V) per vertex for the whole object"""
    n = len(o.data.vertices); co = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', co); set_attr(o, name, fn(co.reshape(-1, 3)))


# ------------------------------------------------------------------ pie
def pie(name, parent, loc, candles=7, seed=1):
    """origin under the dish.  lattice really goes over and under; filling bulges between the strips; rope edge"""
    o = empty(name, loc, parent=parent); r0 = PIE['r']; H = PIE['h']; r = R(seed); g = Geo()
    # fluted dish
    n = 144; a = np.linspace(0, TAU, n, endpoint=False); pr = [(0, .004), (.085, .004), (.098, 0), (.101, .004), (.112, .016), (.128, .032), (.145, .0385), (.158, .0395), (.160, .042), (.157, .0445), (.143, .0440), (.126, .0375), (.108, .020), (.097, .010), (0, .009)]; pr = spline(pr, 46); pr[:, 0] = np.maximum(pr[:, 0], 0); U, A = np.meshgrid(np.arange(46), a, indexing='ij'); rr = pr[U, 0]; fl = .0024 * np.cos(A * 30) * np.clip((rr - .100) / .03, 0, 1); fz = .0018 * np.cos(A * 30) * np.clip((rr - .135) / .02, 0, 1); G = np.stack([(rr + fl) * np.cos(A), (rr + fl) * np.sin(A), pr[U, 1] + fz], -1); g.add(clean(grid(G, closed_v=True, flip=True)), M.ceramic('#4b8286', rough=.14)); g.obj(name + '_dish', o)
    dome = lambda x, y: H + .003 + .0150 * np.clip(1 - (x * x + y * y) / (r0 * .93) ** 2, 0, 1) ** .7
    # filling
    g = Geo(); u = np.linspace(0, 1, 40); T = np.linspace(0, TAU, 120, endpoint=False); U, TT = np.meshgrid(u, T, indexing='ij'); X, Y = U * r0 * .93 * np.cos(TT), U * r0 * .93 * np.sin(TT); Z = dome(X, Y) - .0075 + .0020 * fbm(np.stack([X, Y], -1), 55, 3); g.add(clean(grid(np.stack([X, Y, Z], -1), closed_v=True)), berry('#5f0c26', '#a01c36'))
    pts = []; tries = 0
    while len(pts) < 330 and tries < 9000:
        tries += 1; q = math.sqrt(r.uniform(0, 1)) * r0 * .88; t = r.uniform(0, TAU); p = np.array([q * math.cos(t), q * math.sin(t)]); s = r.uniform(.0058, .0088)
        if all(np.hypot(*(p - b[:2])) > (s + b[2]) * .86 for b in pts): pts.append(np.array([p[0], p[1], s]))
    ball = lathe([(math.sin(t) * 1, -math.cos(t)) for t in np.linspace(0, math.pi, 12)], 16); tone = []
    for x, y, s in pts: p = ball.copy(); p.V = p.V * (1 + .10 * snoise(p.V * .8 + x * 90, 1, 2))[:, None]; g.add(p.tf(sc=(s, s, s * .9), r=(r.uniform(0, 6), r.uniform(0, 6), 0), loc=(x, y, float(dome(x, y)) - .0058 + r.uniform(-.001, .0012))), berry('#6a0f2b', '#c4304a')); tone.append(r.uniform(0, 1))
    f = g.obj(name + '_filling', o); nb = [len(p.V) for p, _ in g.items]; set_attr(f, 'tone', np.concatenate([np.full(nb[0], .2)] + [np.full(k, t) for k, t in zip(nb[1:], tone)]))
    # lattice
    g = Geo(); ns = PIE['strips']; sw = PIE['sw']; pitch = 2 * r0 * .93 / (ns + .25); sec = []
    for t in np.linspace(0, TAU, 18, endpoint=False): c, s = math.cos(t), math.sin(t); sec.append((np.sign(s) * abs(s) ** .75 * .0032 + (.0008 if s > 0 else 0), np.sign(c) * abs(c) ** .55 * sw / 2))
    for dr in (0, 1):
        for i in range(ns):
            c = (i - (ns - 1) / 2) * pitch; L = math.sqrt(max(0, (r0 * .955) ** 2 - c * c)); t = np.linspace(-L, L, 64); wob = .0012 * np.sin(t * 38 + i * 2 + dr); w = np.cos((t / pitch + (ns - 1) / 2) * math.pi) * (1 if (i + dr) % 2 else -1); x, y = (t, c + wob) if dr == 0 else (c + wob, t); z = dome(x, y) + .0030 * np.sign(w) * np.abs(w) ** .6 + .0018 - .006 * np.clip((np.abs(t) / L - .93) / .07, 0, 1); wid = 1 + .05 * np.sin(t * 60 + i); P_ = np.stack([x + 0 * t, y + 0 * t, z], -1); g.add(sweep(P_, wid, sec=sec, up=(0, 0, 1)), crust())
    # edge: two ropes twisted round each other on a pastry ring
    a = np.linspace(0, TAU, 360, endpoint=False); RR = r0 * .985; zc = H + .0095; tw = 21
    g.add(sweep(np.stack([np.cos(a) * RR, np.sin(a) * RR, np.full(360, zc - .0060)], -1), 1, sec=[(.0050 * math.cos(t), .0135 * math.sin(t)) for t in np.linspace(0, TAU, 14, endpoint=False)], closed=True, up=(0, 0, 1)), crust())
    for ph in (0, math.pi): p = a * tw + ph; rad = RR + np.cos(p) * .0062; g.add(sweep(np.stack([np.cos(a) * rad, np.sin(a) * rad, zc + np.sin(p) * .0046 + .0012], -1), .0079 * (1 + .05 * np.sin(a * 13 + ph)), 14, closed=True), crust())
    # pastry leaves and a heart in the middle
    for k in range(5):
        t = k * TAU / 5 + .3; L = P.leaf_part(.040, .021, .25, .18, .0032, 7, 11); g.add(P.orient(L, (.010 * math.cos(t), .010 * math.sin(t), float(dome(0, 0)) + .0088), (math.cos(t), math.sin(t), -.05), 0), crust())
    import party; g.add(prism(party.heart_outline(.0165, 40), .0052, .0022, 3, .0022).tf(loc=(0, 0, float(dome(0, 0)) + .0150)), crust())
    c = g.obj(name + '_crust', o); me = c.data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); V = co.reshape(-1, 3).astype(float); N_ = np.concatenate([normals(p) for p, _ in g.items]); rad = np.hypot(V[:, 0], V[:, 1]); up = np.clip(N_[:, 2], 0, 1); rel = np.clip((V[:, 2] - dome(V[:, 0], V[:, 1])) / .008, -1, 1.2); side = np.clip((V[:, 2] - zc) / .010, 0, 1) * (rad > r0 * .9); set_attr(c, 'brown', np.clip(.16 + .26 * up ** 1.5 + .40 * np.clip(rel, 0, 1) ** 1.3 * (rad < r0 * .9) + .40 * side * up + .16 * fbm(V, 20, 5) + .12 * np.clip(rad / r0, 0, 1) ** 3, 0, 1))
    o['top'] = float(dome(0, 0)) + .006
    if candles: candle_ring(o, name, candles, float(dome(.085, 0)) + .002, .092)
    return o


CANDC = ['#c05c76', '#e0b262', '#5b9397', '#d3824e', '#a99bc4']


def candle(name, parent, loc, col='#c05c76', h=.075, seed=0, lit=True):
    """slim twisted birthday candle with a flame; flame is its own object '<name>_flame'"""
    o = empty(name, loc, parent=parent); g = Geo(); n = 40; z = np.linspace(-.012, h, n); tw = z * 130; a = np.linspace(0, TAU, 12, endpoint=False); rad = .0038 * (1 + .09 * np.cos(a * 3)); G = np.stack([np.stack([rad * np.cos(a + t) * (1 if k < n - 1 else .7), rad * np.sin(a + t) * (1 if k < n - 1 else .7), np.full(12, zz)], -1) for k, (zz, t) in enumerate(zip(z, tw))]); g.add(grid(G, closed_v=True, flip=True), wax(col)); sp = np.linspace(0, h * .985, 60); g.add(sweep(np.stack([.0037 * np.cos(sp * 130 + .0), .0037 * np.sin(sp * 130), sp], -1), .00062, 5), wax('#fbf0da')); g.add(lathe([(.0030, h - .0004), (.0012, h - .0012), (0, h - .0012)], 12), wax('#f6ead2')); g.add(sweep([(0, 0, h - .001), (.0003, 0, h + .004), (.0012, 0, h + .0075)], .0007, 5), M.paint('#3b2d2a', .8)); g.obj(name + '_wax', o)
    if lit: f = Geo(); f.add(flame_part(seed).tf(loc=(.0008, 0, h + .0035)), flame()); x = f.obj(name + '_flame', o, ao=False); x.visible_shadow = False; x['flame'] = 1
    return o


def flame_part(seed=0, s=1.0):
    pr = spline([(0, 0), (.0030, .0022), (.0042, .0068), (.0032, .0135), (.0012, .0205), (0, .0245)], 20); pr[:, 0] = np.maximum(pr[:, 0], 0); p = lathe(pr * s, 16); z = p.V[:, 2] / (.0245 * s); p.V[:, 0] += .0022 * s * np.sin(z * 2.4 + seed) * z; L = p.F
    p.F = [(f, np.stack([u[..., 0], p.V[f][..., 2] / (.0245 * s)], -1)) for f, u in L]; return p


def candle_ring(o, name, n, z, rad):
    for k in range(n): a = k * TAU / n + .35; candle(f'{name}_candle_{k}', o, (math.cos(a) * rad, math.sin(a) * rad, z), CANDC[k % 5], .070 + .004 * math.sin(k * 2.3), k)


# ------------------------------------------------------------------ roast chicken
def _sdf_chicken(n=120):
    """body, thighs, drumsticks, wings melted together; breast towards +Z, legs towards +X"""
    lo = np.array([-.135, -.112, -.012]); hi = np.array([.185, .112, .150]); st = (hi - lo).max() / n; ax = [np.arange(l, h, st) for l, h in zip(lo, hi)]; X, Y, Z = np.meshgrid(*ax, indexing='ij'); Q = np.stack([X, Y, Z], -1); D = None
    def ell(c, r, rot_=(0, 0, 0)):
        p = (Q - np.array(c)) @ rot(*rot_); k = np.linalg.norm(p / np.array(r), axis=-1); k2 = np.linalg.norm(p / np.array(r) ** 2, axis=-1); return k * (k - 1) / (k2 + 1e-9)
    def cap(a, b, ra, rb):
        a, b = np.array(a), np.array(b); ab = b - a; t = np.clip(((Q - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(Q - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
    def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
    D = su(ell((-.005, 0, .052), (.102, .070, .048)), ell((-.022, 0, .070), (.086, .060, .056), (0, .10, 0)), .020)        # back and the big full breast
    for s in (-1, 1):
        D = su(D, ell((-.030, s * .022, .086), (.070, .038, .036), (0, .12, 0)), .030)                                             # two breast halves, soft
        D = su(D, ell((.040, s * .060, .056), (.056, .034, .042), (0, .15, s * -.25)), .016)                                       # thighs
        D = su(D, cap((.056, s * .068, .064), (.112, s * .042, .084), .030, .0205), .014); D = su(D, cap((.112, s * .042, .084), (.138, s * .031, .091), .0185, .0120), .007)
        D = su(D, cap((-.074, s * .056, .078), (-.020, s * .086, .054), .0230, .0180), .014); D = su(D, cap((-.020, s * .086, .054), (-.070, s * .088, .046), .0170, .0135), .007); D = su(D, cap((-.070, s * .088, .046), (-.104, s * .068, .050), .0120, .0060), .006)
    D = su(D, ell((.090, 0, .040), (.030, .020, .014), (0, .4, 0)), .012)
    groove = np.exp(-(Y / .006) ** 2) * np.clip((Z - .07) / .05, 0, 1) * np.exp(-((X + .03) / .08) ** 2) * .0030; D = D + groove
    D = gaussian_filter(D, .8); D += .0013 * fbm(Q, 28, 3) + .0007 * snoise(Q, 75, 9) + .0006 * np.abs(snoise(Q, 48, 12)); V, F, _, _ = marching_cubes(D, 0, spacing=(st,) * 3); V = V + [a[0] for a in ax]; return Part(V, [(F[:, ::-1], V[F[:, ::-1]][..., :2])])


def needles(g, p, d, L, seed, col=('#5b7338', '#9bb063')):
    """rosemary sprig"""
    r = R(seed); d = np.array(d, float); d /= np.linalg.norm(d); pts = spline([p, np.array(p) + d * L * .5 + [0, 0, .006], np.array(p) + d * L + [0, 0, .002]], 12); g.add(sweep(pts, np.linspace(.0016, .0009, 12), 5), M.wood('#5b4a2c', '#8a7547', 4)); mt = M.foliage(*col, vein=0, transl=.2)
    for k in range(int(L / .0024)):
        t = k / (L / .0024); i = min(10, int(t * 11)); a = k * 2.4; x = np.cross(d, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(x, d); dd = d * .75 + (x * math.cos(a) + y * math.sin(a)) * .8; g.add(P.orient(P.leaf_part(.019 * (1.1 - .5 * t) * r.uniform(.8, 1.2), .0026, .5, .1, .0006, 3, 5, 0), pts[i] + (pts[i + 1] - pts[i]) * (t * 11 - i), dd, r.uniform(0, 1)), mt)


def parsley(g, p, s, seed):
    """a curly bunch"""
    r = R(seed); mt = M.foliage('#55843a', '#a9c866', vein=3, transl=.4)
    for k in range(20):
        a = k * 2.4; q = math.sqrt((k + .5) / 20) * s; c = np.array(p) + [math.cos(a) * q, math.sin(a) * q, .010 + .012 * (1 - (q / s) ** 2) + r.uniform(-.002, .003)]
        for m in range(3): b = a + (m - 1) * 1.0; L = .016 * r.uniform(.8, 1.2); u = np.linspace(-1, 1, 9); v = np.linspace(0, 1, 6); U, V = np.meshgrid(u, v, indexing='ij'); W = L * .42 * (V ** .6) * (1 + .22 * np.cos(U * 9) * V); G = np.stack([U * W, V * L * (1 - .35 * U ** 2) , .0030 * np.sin(U * 10 + k) * V + .004 * V * np.abs(U)], -1); g.add(P.orient(sheet(G, .0005, uv=np.stack([U * .5 + .5, V], -1), round_edge=False), c, (math.cos(b), math.sin(b), .45), r.uniform(-.4, .4)), mt)


def roast(name, parent, loc, seed=3):
    """oval platter; chicken on a bed of roasted potatoes, carrots, tomatoes, lemon and herbs"""
    o = empty(name, loc, parent=parent); r = R(seed); g = Geo(); rx, ry = .255, .182
    pl = lathe([(0, .004), (.55, .004), (.60, 0), (.64, .003), (.78, .010), (.95, .020), (1.0, .0225), (.995, .0255), (.94, .0245), (.78, .0145), (.64, .0085), (0, .0085)], 96, smooth=50, uvscale=.2); wav = 1 + .016 * np.cos(np.arctan2(pl.V[:, 1], pl.V[:, 0]) * 16) * np.clip((np.hypot(pl.V[:, 0], pl.V[:, 1]) - .8) / .2, 0, 1); pl.V[:, 0] *= rx * wav; pl.V[:, 1] *= ry * wav; g.add(pl, M.ceramic('#fbf0de'))
    for f, z, w in ((.965, .0245, .0022), (.80, .0170, .0012)): a = np.linspace(0, TAU, 110, endpoint=False); wv = 1 + .016 * np.cos(a * 16) * max(0, (f - .8) / .2); g.add(sweep(np.stack([np.cos(a) * rx * f * wv, np.sin(a) * ry * f * wv, np.full(110, z)], -1), 1, sec=[(.0006 * math.cos(t), w * math.sin(t)) for t in np.linspace(0, TAU, 6, endpoint=False)], closed=True, up=(0, 0, 1)), M.ceramic('#3f7f83'))
    g.obj(name + '_platter', o)
    b = _sdf_chicken(); g = Geo(); g.add(b.tf(r=(0, -.04, 0), loc=(-.008, 0, .016)), roastskin()); c = g.obj(name + '_bird', o); V = b.V; N_ = normals(b); hz = np.clip((V[:, 2] - .05) / .10, 0, 1); legs = np.exp(-(((V[:, 0] - .125) / .03) ** 2)) + np.exp(-(((V[:, 0] + .09) / .03) ** 2 + ((np.abs(V[:, 1]) - .08) / .02) ** 2)); set_attr(c, 'brown', np.clip(.34 + .22 * np.clip(N_[:, 2], 0, 1) * hz + .28 * legs + .30 * fbm(V, 14, 4) + .10 * hz - .12 * np.clip(-N_[:, 2], 0, 1), 0, 1))
    g = Geo(); bone = M.ceramic('#f0dfc0', rough=.4); tie = M.cloth('#efe2c8', 300)
    for s in (-1, 1):
        p0 = np.array([.131, s * .031, .1015]); d = np.array([.024, -s * .009, .005]); g.add(sweep([p0 - d * .4, p0 + d * .6, p0 + d * 1.3], [.0066, .0052, .0058], 12), bone); [g.add(lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, math.pi, 10)], 14).tf(sc=.0070, loc=p0 + d * 1.45 + [0, q * .0046, 0]), bone) for q in (-1, 1)]
        a = np.linspace(0, TAU, 22, endpoint=False)
    a = np.linspace(0, TAU, 60, endpoint=False)                                   # string round both legs with a small bow
    for dz in (-.0022, .0022): g.add(sweep(np.stack([.126 + .004 * np.cos(a * 2) + dz, np.sin(a) * .0475, .1005 + np.cos(a) * .0175 + .006 * np.cos(a * 2) * 0], -1), .0015, 7, closed=True), tie)
    for s in (-1, 1): g.add(sweep(spline([(.128, 0, .1185), (.132, s * .014, .1295), (.134, s * .024, .1235), (.131, s * .012, .118), (.129, 0, .119)], 22), .0015, 6), tie); g.add(sweep(spline([(.129, 0, .1185), (.139, s * .010, .1175), (.149, s * .017, .1065)], 12), .0015, 6), tie)
    g.obj(name + '_ties', o)
    g = Geo(); items = []
    def spot(k, n, f, jit=.02): t = k / n * TAU + r.uniform(-.06, .06); return np.array([math.cos(t) * (rx * f + r.uniform(-jit, jit) * .5), math.sin(t) * (ry * f + r.uniform(-jit, jit) * .5)]), t
    def spud(x, y, z, s):
        p = lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, math.pi, 20)], 26); q = p.V.copy(); p.V = q * (1 + .16 * snoise(q * .7 + x * 50, 1, 2) + .05 * snoise(q * 2 + y * 70, 1, 3))[:, None]; cut = p.V[:, 2] > .42; p.V[cut, 2] = .42 + (p.V[cut, 2] - .42) * .12; g.add(p.tf(sc=(s * 1.25, s, s * .95), r=(r.uniform(-.6, .6), r.uniform(-.6, .6), r.uniform(0, 6)), loc=(x, y, z)), potato())
    def carrot(x, y, z, a, L):
        t = np.linspace(0, 1, 16); rd = .0105 * (1 - .72 * t ** 1.3) * (1 + .04 * np.sin(t * 40)); rd[0] *= .7; pts = np.stack([t * L - L / 2, .006 * np.sin(t * 3 + x * 40), 0 * t], -1); g.add(sweep(pts, rd, 16).tf(r=(0, r.uniform(-.1, .1), a), loc=(x, y, z)), veg('#cf6a22', '#e88a35'))
        for k in range(4): q = np.array([-L / 2, .006 * math.sin(x * 40), 0]); e = q + [-.016 - .004 * k, (k - 1.5) * .0035, .004]; g.add(sweep([q, (q + e) / 2 + [0, 0, .002], e], [.0019, .0016, .0009], 6).tf(r=(0, 0, a), loc=(x, y, z)), veg('#5f7d36', '#8fa852'))
    def tom(x, y, z, s):
        p = lathe(spline([(0, -.92), (.55, -.84), (.97, -.25), (.95, .35), (.55, .80), (.16, .78), (0, .70)], 22), 26); g.add(p.tf(sc=s, r=(r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(0, 6)), loc=(x, y, z)), tomato()); d = np.array([r.uniform(-.3, .3), r.uniform(-.3, .3), 1]); base = np.array([x, y, z]) + d / np.linalg.norm(d) * s * .76
        for k in range(5): a = k * TAU / 5; g.add(P.orient(P.leaf_part(s * .75, s * .20, .5, .1, .0006, 3, 6), base, (math.cos(a), math.sin(a), .1), 0), M.foliage('#48682f', '#7f9f4c', vein=0))
        g.add(sweep([base, base + [.001, .001, s * .35]], .0009, 5), M.foliage('#48682f', '#7f9f4c', vein=0))
    n = 21
    for k in range(n):
        (x, y), t = spot(k, n, .745); z = .030
        if k % 5 in (1, 4): carrot(x, y, z + .004, t + math.pi / 2 + r.uniform(-.5, .5), r.uniform(.072, .090))
        elif k % 5 == 3: tom(x, y, z + .004, r.uniform(.0170, .0200))
        else: spud(x, y, z + .001, r.uniform(.0200, .0240))
    for k in range(15):
        (x, y), t = spot(k + .5, 15, .60, .012); q = k % 5
        if q == 2: tom(x, y, .046, .0165)
        elif q == 4: carrot(x, y, .046, t + .5, .075)
        else: spud(x, y, .040, .021)
    for k, (x, y, a) in enumerate(((-.150, .060, .5), (.128, -.088, -.6), (-.118, -.098, .9))):        # lemon slices
        q = Geo(); t = np.linspace(0, TAU, 40, endpoint=False); O = np.stack([np.cos(t), np.sin(t)], -1); T_ = dict(r=(.55 * math.cos(a) + .2, .5, a), loc=(x, y, .052)); g.add(prism(O * .0225, .0042, .0014, 2).tf(**T_), veg('#e3b32c', '#f0cb4e', stretch=0)); g.add(prism(O * .0200, .0046, .0006, 1).tf(**T_), veg('#f6eccb', '#fbf4de', stretch=0))
        for m in range(8): b = m * TAU / 8; w = np.linspace(-.30, .30, 6); seg = np.concatenate([[[.0025 * math.cos(b), .0025 * math.sin(b)]], np.stack([np.cos(b + w) * .0180, np.sin(b + w) * .0180], -1)]); g.add(prism(seg, .0052, .0008, 1).tf(**T_), veg('#eec445', '#f7dc7a', .12, stretch=0))
    g.obj(name + '_vegetables', o); g = Geo()
    for k, (x, y, z, a, L) in enumerate(((-.165, .020, .050, 2.6, .085), (.150, .075, .046, .5, .080), (.060, -.128, .046, -1.0, .075), (-.060, .128, .046, 2.0, .078), (-.045, .012, .137, .5, .070), (-.030, -.014, .136, -.5, .060))): needles(g, (x - math.cos(a) * L / 2, y - math.sin(a) * L / 2, z), (math.cos(a), math.sin(a), .06), L, k)
    parsley(g, (-.172, -.058, .040), .026, 1); parsley(g, (.168, .012, .038), .026, 2); parsley(g, (.030, .136, .036), .024, 3); parsley(g, (-.006, -.142, .034), .022, 4); g.obj(name + '_herbs', o); return o
