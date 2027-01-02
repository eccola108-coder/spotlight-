"""The town outside the window: crooked old houses with lit windows, golden trees, wet street, lanterns, plain bunting.
Painted sky on a big curved wall (two versions: dusk, night)."""
import math
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *

R = np.random.default_rng
GZ = STREET['ground']


def ground_z(x, y):
    """flat near the house, rising gently to the back of the town"""
    t = np.clip((np.asarray(y, float) - 18) / 32, 0, 1); return GZ + 3.1 * t * t * (3 - 2 * t) + .25 * np.sin(np.asarray(x) * .13 + 1) * t


# ------------------------------------------------------------------ materials
@M.cached
def facade(name, col):
    s = M.N(name); o = s.obj(); n = s.noise(o, .7, 4, .6); f = s.noise(o, 9, 3); z = s.sep(s.uv())[1]; c = s.mix(s.rng(n, .3, .7), M.lin(col, .80), M.lin(col, 1.08)); c = s.mix(s.rng(z, 1.2, 0.0, 0, .5), c, M.lin(col, .5)); c = s.mix(s.math('MULTIPLY', s.rng(f, .5, .8), .25), c, M.lin(col, 1.25))
    return s.done(s.pbr(c, .9, s.bump(f, .3, .02), spec=.2))


@M.cached
def roof(name, col):
    """rows of beaver-tail tiles"""
    s = M.N(name); x, y, _ = s.sep(s.uv()); row = s.math('DIVIDE', y, .24); ri = s.math('FLOOR', row); fr = s.math('FRACT', row); cx = s.math('ADD', s.math('DIVIDE', x, .20), s.math('MULTIPLY', ri, .5)); ci = s.math('FLOOR', cx); fx = s.math('ABSOLUTE', s.math('SUBTRACT', s.math('FRACT', cx), .5))
    cmb = s.n('ShaderNodeCombineXYZ'); s.put(cmb.inputs[0], ci); s.put(cmb.inputs[1], ri); wn = s.n('ShaderNodeTexWhiteNoise'); s.put(wn.inputs[0], cmb.outputs[0]); edge = s.math('ADD', fr, s.math('MULTIPLY', s.math('MULTIPLY', fx, fx), -1.2)); sh = s.rng(edge, 0, .32, .45, 1); big = s.noise(s.obj(), .6, 3)
    c = s.mix(wn.outputs[0], M.lin(col, .72), M.lin(col, 1.15)); c = s.mix(s.rng(big, .3, .7), c, s.mix(1.0, c, M.lin('#b8a0a8'), 'MULTIPLY')); c = s.mix(sh, s.mix(1.0, c, M.lin('#6a4a52'), 'MULTIPLY'), c); return s.done(s.pbr(c, .7, s.bump(fr, .5, .03), spec=.35))


@M.cached
def pane(name, lit=2.2):
    s = M.N(name); c = s.img('panes', s.uv(), ext='EXTEND'); k = s.n('ShaderNodeValue'); k.name = k.label = 'power'; k.outputs[0].default_value = lit; return s.done(s.pbr(c, .2, em=c, em_s=k.outputs[0]))


@M.cached
def autumn(name):
    """leaves: gold to rust by the point layer 'tone'; light shines through"""
    s = M.N(name); t = s.attr('tone'); c = s.ramp(t, [(0, '#8f8a3e'), (.22, '#d6a640'), (.5, '#e0a13a'), (.72, '#cf7434'), (1, '#a8452f')]); n = s.noise(s.obj(), 1.5, 2); c = s.mix(s.rng(n, .3, .7, 0, .35), c, s.mix(1.0, c, M.lin('#c98a7a'), 'MULTIPLY')); return s.done(s.mixs(.45, s.pbr(c, .55, spec=.3), s.transl(c)))


@M.cached
def ground(name):
    M.tex('street'); s = M.N(name); v = s.uv(); c = s.img('street', v, ext='EXTEND'); w = s.img('street_h', v, ext='EXTEND', data=True); n = s.noise(s.obj(), 6, 3); return s.done(s.pbr(c, s.rng(w, 0, 1, .85, .22), s.bump(n, s.rng(w, 0, 1, .5, .08), .03), spec=.4))


@M.cached
def skymat(name, kind):
    s = M.N(name); c = s.img('sky_' + kind, s.uv(), ext='EXTEND'); k = s.n('ShaderNodeValue'); k.name = k.label = 'power'; k.outputs[0].default_value = 1.0; return s.done(s.emit(c, k.outputs[0]))


# ------------------------------------------------------------------ houses
WALLC = ['#c98a78', '#d8b078', '#9fae94', '#8fa3b4', '#d9c3a0', '#b9788a', '#c79a62', '#a79ab8']
ROOFC = ['#8d4a3c', '#7a4a52', '#6f5560', '#9a5a40', '#5f5468']


def _gable(w, d, rise, ov, t=.13, side='x'):
    """two curved roof slopes with a slight sag and overhang, ridge along x; uv metres"""
    out = []; n = 9; xs = np.linspace(-w / 2 - ov, w / 2 + ov, 7); k = np.linspace(0, 1, n); L = math.hypot(d / 2 + ov, rise)
    for sg in (-1, 1):
        yy = sg * (d / 2 + ov) * (1 - k); zz = rise * k - .30 * rise * .35 * np.sin(k * math.pi) - ov * .35 * (1 - k) ** 3 * 0; sag = -.05 * (1 - (xs / (w / 2)) ** 2)
        G = np.stack([np.repeat(xs[:, None], n, 1), np.repeat(yy[None], 7, 0), zz[None] + sag[:, None]], -1); uv = np.stack(np.meshgrid(xs, k * L, indexing='ij'), -1); out.append(sheet(G if sg < 0 else G[::-1], t, uv=uv if sg < 0 else uv[::-1]))
    return join(out)


def win(g, x, z, w, h, r, lit, arch=False, cross=True):
    """window on a facade at y=0 looking to -Y"""
    fr = M.paint('#efe4d2', .6); k = int(r.integers(8)); u0, v0 = (k % 4) / 4, 1 - (k // 4 + 1) / 2; uv = [(u0 + .004, v0 + .004), (u0 + .246, v0 + .004), (u0 + .246, v0 + .496), (u0 + .004, v0 + .496)]
    g.add(quad((x - w / 2, -.02, z - h / 2), (x + w / 2, -.02, z - h / 2), (x + w / 2, -.02, z + h / 2), (x - w / 2, -.02, z + h / 2), uv), pane() if lit else M.enamel('#39405f', .12)); b = .085
    g.add(frame(w + 2 * b, h + 2 * b, [(0, 0), (0, .06), (.015, .075), (b - .02, .07), (b, .05), (b, .01)]).tf(r=(math.pi / 2, 0, 0), loc=(x, 0, z)), fr)
    if cross: g.add(rbox(.05, .05, h, .01, 1).tf(loc=(x, -.03, z)), fr); g.add(rbox(w, .05, .045, .01, 1).tf(loc=(x, -.03, z + h * .18)), fr)
    g.add(rbox(w + .34, .20, .07, .02, 1).tf(loc=(x, -.07, z - h / 2 - b)), fr)


def house(name, root, loc, w, d, floors, seed, ry=0.0, shop=False, gable_front=False, fh=2.9, scale=1.0):
    r = R(seed); g = Geo(); wall = facade(WALLC[seed % len(WALLC)]); rf = roof(ROOFC[(seed * 3 + 1) % len(ROOFC)]); tr = M.paint('#e9dcc8', .6); H = floors * fh + .35; Hb = H + 4
    p = rbox(w, d, Hb, .10, 2, (4, 3, 6), off=(0, Hb / 2 - 4)); z = p.V[:, 2]; lean = r.uniform(-.012, .012); p.V[:, 0] = p.V[:, 0] * (1 + .018 * (z + Hb / 2) / Hb); p.V[:, 2] += Hb / 2 - 4; p.V[:, 0] += lean * p.V[:, 2]; g.add(p, wall); yf = -d / 2
    fac = Geo(); nc = max(2, int(round(w / 1.95))); cw = (w - .7) / nc
    for f in range(floors):
        zc = .35 + f * fh + 1.55
        if f: fac.add(rbox(w + .16, .16, .15, .035, 2).tf(loc=(0, -.03, .35 + f * fh + .05)), tr)
        for c in range(nc):
            x = -w / 2 + .35 + cw * (c + .5)
            if f == 0 and shop:
                continue
            if f == 0 and c == nc // 2:
                fac.add(rbox(1.15, .12, 2.25, .03, 2).tf(loc=(x, -.01, 1.25)), M.paint(['#5b3a46', '#3f5f5f', '#7a4a30'][seed % 3], .5)); fac.add(quad((x - .35, -.09, 1.75), (x + .35, -.09, 1.75), (x + .35, -.09, 2.15), (x - .35, -.09, 2.15), [(.02, .6), (.2, .6), (.2, .9), (.02, .9)]), pane()); continue
            win(fac, x, zc, .98, 1.42, r, r.uniform() < .66)
        if f == 0 and shop:
            win(fac, -w * .17, 1.45, w * .50, 1.55, r, True, cross=False); fac.add(rbox(1.05, .12, 2.25, .03, 2).tf(loc=(w * .29, -.01, 1.25)), M.paint('#5b3a46', .5)); fac.add(quad((w * .29 - .33, -.09, 1.1), (w * .29 + .33, -.09, 1.1), (w * .29 + .33, -.09, 2.1), (w * .29 - .33, -.09, 2.1), [(.02, .6), (.2, .6), (.2, .9), (.02, .9)]), pane())
            n = 12; aw = w * .60
            for k in range(n):
                x0 = -w * .17 - aw / 2 + k * aw / n; u = np.linspace(0, 1, 4); vv = np.linspace(0, 1, 7); U, V = np.meshgrid(u, vv, indexing='ij'); G = np.stack([x0 + U * aw / n, -.05 - 1.05 * V, 2.75 - .55 * V - .05 * np.sin(U * math.pi) * (V > .9)], -1); fac.add(sheet(G, .02), M.cloth(['#b4506a', '#f2e4c9'][k % 2] if seed % 2 else ['#3f7f83', '#f2e4c9'][k % 2], 60))
    g.items += [(p.tf(loc=(0, yf, 0)), g.mats.index(m) if m in g.mats else (g.mats.append(m) or len(g.mats) - 1)) for p, m in [(a, fac.mats[i]) for a, i in fac.items]]
    rise = r.uniform(.50, .66) * (w if gable_front else d) * .62; ov = .42
    if gable_front:
        g.add(_gable(d, w, rise, ov).tf(r=(0, 0, math.pi / 2), loc=(0, 0, H - .05)), rf); tri = np.array([(-w / 2, 0), (w / 2, 0), (0, rise * .97)]); k = np.linspace(0, 1, 9); G = np.stack([np.stack([-w / 2 * (1 - k), np.full(9, yf + .02), rise * k - .105 * rise * np.sin(k * math.pi) + H - .1], -1), np.stack([w / 2 * (1 - k), np.full(9, yf + .02), rise * k - .105 * rise * np.sin(k * math.pi) + H - .1], -1)]); g.add(grid(G), wall)
        sub = Geo(); win(sub, 0, H + rise * .32, .95, 1.15, r, True); [g.add(p.tf(loc=(0, yf + .02, 0)), sub.mats[i]) for p, i in sub.items]
    else:
        g.add(_gable(w, d, rise, ov).tf(loc=(0, 0, H - .05)), rf)
        for sg in (-1, 1): k = np.linspace(0, 1, 9); yy = d / 2 * (1 - k); zz = rise * k - .105 * rise * np.sin(k * math.pi) + H - .1; g.add(grid(np.stack([np.stack([np.full(9, sg * w / 2), -yy, zz], -1), np.stack([np.full(9, sg * w / 2), yy, zz], -1)]), flip=sg < 0), wall)
        nd = 1 if w < 6 else 2
        for k in range(nd):
            x = (k - (nd - 1) / 2) * w * .48; zd = H + rise * .30; yd = -d / 2 + d / 2 * .22; g.add(rbox(1.35, 1.7, 1.5, .05, 2).tf(loc=(x, yd + .85, zd)), wall); g.add(_gable(1.9, 1.35, .62, .2, .09).tf(r=(0, 0, math.pi / 2), loc=(x, yd + .85, zd + .74)), rf); sub = Geo(); win(sub, x, zd + .05, .72, .88, r, r.uniform() < .7); [g.add(p.tf(loc=(0, yd, 0)), sub.mats[i]) for p, i in sub.items]
            kk = np.linspace(0, 1, 5); g.add(grid(np.stack([np.stack([x - .67 * (1 - kk), np.full(5, yd + .01), zd + .74 + .60 * kk], -1), np.stack([x + .67 * (1 - kk), np.full(5, yd + .01), zd + .74 + .60 * kk], -1)])), wall)
    g.add(rbox(w + .30, .22, .20, .05, 2).tf(loc=(0, yf - .05, H - .08)), tr)
    for k in range(r.integers(1, 3)):
        x = r.uniform(-.34, .34) * w; br = facade('#9a5f4c'); zz = H + rise * .95; g.add(rbox(.62, .55, 1.7, .05, 2).tf(loc=(x, d * .08, zz)), br); g.add(rbox(.78, .70, .16, .05, 2).tf(loc=(x, d * .08, zz + .85)), tr)
        for q in (-.15, .15): g.add(lathe([(.10, 0), (.12, .05), (.10, .30), (.12, .34), (.08, .34), (.08, 0)], 12).tf(loc=(x + q, d * .08, zz + .9)), M.paint('#9a5f4c', .8))
    return g.obj(name, root, loc, (0, 0, ry), scale, ao=False)


# ------------------------------------------------------------------ trees
def tree_mesh(name, root, seed, h=8.0, spread=3.0, nleaf=5200, trunk=.17, gold=.4):
    """branches grown level by level, leaves hang round the twigs; 'tone' gives every leaf its colour"""
    r = R(seed); g = Geo(); bark = M.wood('#4a3a3a', '#7a6356', .5, .9, 0); tips = []
    def grow(p, d, L, rad, lev):
        n = 7; pts = [p]; dd = np.array(d, float)
        for k in range(n - 1): dd = dd + r.normal(0, .12, 3) + [0, 0, .05 if lev else 0]; dd /= np.linalg.norm(dd); pts.append(pts[-1] + dd * L / (n - 1))
        pts = np.array(pts); g.add(sweep(spline(pts, 9), np.linspace(rad, rad * .55, 9), 7 if lev < 2 else 5, caps=False), bark)
        if lev >= 2: tips.extend(pts[2:]); 
        if lev == 3: return
        kids = (6, 4, 3)[lev] + r.integers(2)
        for k in range(kids):
            t = .40 + .6 * (k + r.uniform(0, .8)) / kids if lev else .42 + .58 * (k + .5) / kids; i = min(n - 1, int(t * (n - 1))); a = k * 2.4 + r.uniform(-.4, .4); up = .55 if lev == 0 else .35; x = np.cross(dd, [.1, .2, 1]); x /= np.linalg.norm(x); y = np.cross(dd, x); nd = dd * up + (x * math.cos(a) + y * math.sin(a)) * .8; nd /= np.linalg.norm(nd); grow(pts[i], nd, L * (.62 if lev else .44 * spread / 3) * r.uniform(.8, 1.15), rad * (.50 if lev == 0 else .55), lev + 1)
    grow(np.zeros(3), (0, 0, 1), h * .62, trunk, 0); tips = np.array(tips); V = []; F = []; T = []; c = tips.mean(0)
    idx = r.integers(len(tips), size=nleaf); P0 = tips[idx] + r.normal(0, .26, (nleaf, 3)); sz = r.uniform(.10, .19, nleaf); nrm = P0 - c; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); nrm = nrm + r.normal(0, .7, (nleaf, 3)) + [0, 0, .5]; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); a = r.normal(0, 1, (nleaf, 3)); a[:, 2] -= .8; x = np.cross(nrm, a); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(nrm, x)
    shp = [(0, -1, 0), (.62, -.25, .18), (.45, .55, .12), (0, 1, 0), (-.45, .55, .12), (-.62, -.25, .18)]; VV = np.stack([P0 + sz[:, None] * (x * s[0] + y * s[1] + nrm * s[2]) for s in shp], 1).reshape(-1, 3); b = np.arange(nleaf)[:, None] * 6; q = np.concatenate([b + [0, 1, 2, 3], b + [0, 3, 4, 5]]); uv = np.zeros((len(q), 4, 2)); g.add(Part(VV, [(q, uv)]), autumn())
    nb = sum(len(p.V) for p, _ in g.items[:-1]); tone = np.clip(gold + .25 * snoise(P0, .55, seed) + r.normal(0, .13, nleaf) + .12 * (c[2] - P0[:, 2]) / 2, 0, 1); o = g.obj(name, root, ao=False); at = o.data.attributes.new('tone', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.concatenate([np.zeros(nb), np.repeat(tone, 6)]).astype(np.float32)); return o


def leaves_mesh(name, root, P0, sz, seed, flat=True, tone=None):
    """loose leaves with a little lobed outline"""
    r = R(seed); n = len(P0); th = np.linspace(0, TAU, 10, endpoint=False); rad = np.array([1, .55, .95, .5, .8, .35, .8, .5, .95, .55]); nrm = r.normal(0, .25 if flat else 1, (n, 3)) + ([0, 0, 1] if flat else [0, 0, 0]); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True); a = r.normal(0, 1, (n, 3)); x = np.cross(nrm, a); x /= np.linalg.norm(x, axis=1, keepdims=True); y = np.cross(nrm, x)
    ring = [(math.cos(t) * k, math.sin(t) * k, .22 * k * k * (1 if i % 2 else .6)) for i, (t, k) in enumerate(zip(th, rad))]; VV = np.stack([P0] + [P0 + sz[:, None] * (x * s[0] + y * s[1] + nrm * s[2]) for s in ring], 1).reshape(-1, 3); b = np.arange(n)[:, None] * 11; q = np.concatenate([b + [0, 1 + i, 1 + (i + 1) % 10, 1 + (i + 2) % 10] for i in range(0, 10, 2)]); g = Geo(); g.add(Part(VV, [(q, np.zeros((len(q), 4, 2)))]), autumn()); o = g.obj(name, root, ao=False); t = tone if tone is not None else np.clip(r.normal(.55, .2, n), 0, 1); at = o.data.attributes.new('tone', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.repeat(t, 11).astype(np.float32)); return o


def lantern(name, root, loc):
    g = Geo(); ir = M.paint('#3b3a4c', .4); g.add(lathe([(0, 0), (.16, 0), (.17, .08), (.10, .16), (.08, .5), (.11, .56), (.06, .64), (.05, 1.5), (.045, 3.2), (.07, 3.26), (.05, 3.34), (.05, 3.42), (0, 3.42)], 16), ir); z = 3.42
    g.add(lathe([(0, z), (.09, z), (.11, z + .05), (.17, z + .50)], 6), M.glow('#ffc878', 7.0)); g.add(lathe([(.24, z + .50), (.25, z + .54), (.14, z + .70), (.05, z + .76), (.03, z + .88), (0, z + .9)], 6), ir)
    for k in range(6): a = k * TAU / 6; g.add(sweep([(math.cos(a) * .115, math.sin(a) * .115, z + .05), (math.cos(a) * .178, math.sin(a) * .178, z + .50)], .012, 5), ir)
    return g.obj(name, root, loc, ao=False)


def pennants(name, root, p0, p1, sag, n, seed=0, size=.42):
    """plain coloured bunting across the street"""
    g = Geo(); path = catenary(p0, p1, sag, 60); g.add(sweep(path, .018, 5), M.cloth('#efe0c6', 60)); Q = resample(path, n * 2 + 1); cols = ['rose', 'honey', 'teal', '#f2e2c6', 'orange', 'lilac']; r = R(seed)
    for k in range(n):
        a, b = Q[2 * k], Q[2 * k + 1] * .15 + Q[2 * k + 2] * .85; u = np.linspace(0, 1, 5); v = np.linspace(0, 1, 6); U, V = np.meshgrid(u, v, indexing='ij'); mid = (a + b) / 2; w = r.uniform(-.12, .12); G = (a + (b - a) * U[..., None]) * (1 - V[..., None] * .97) + mid * V[..., None] * .97; G[..., 2] -= V * size; G[..., 1] += V * (w + .05 * np.sin(U * 4 + k)); g.add(sheet(G, .012), M.paper(cols[k % 6], .3))
    return g.obj(name, root, ao=False)


def build(root):
    parts = {}; g = Geo(); nx, ny = 50, 60; X, Y = np.meshgrid(np.linspace(-60, 60, nx), np.linspace(3.5, 130, ny), indexing='ij'); g.add(grid(np.stack([X, Y, ground_z(X, Y) - .02], -1), uv=np.stack([(X + 35) / 70, (Y - 3.5) / 70], -1)), ground()); g.obj('street_ground', root, ao=False)
    H = empty('houses', parent=root); parts['houses'] = H
    def gz(x, y): return float(ground_z(x, y))
    #          x      y    w    d  fl seed  ry    shop  gable
    rows = [(-19.0, 46, 7.5, 7, 2, 1, .22, 0, 0), (-11.9, 48, 6.2, 6.5, 2, 4, .12, 1, 1), (-5.6, 49.5, 6.0, 6.5, 2, 2, .05, 0, 0), (11.2, 49, 6.4, 6.5, 2, 5, -.10, 1, 0), (17.3, 47, 5.6, 6.5, 2, 3, -.18, 0, 1), (23.6, 45, 7.0, 7, 2, 8, -.26, 0, 0),
            (-25, 62, 7, 7, 2, 11, .2, 0, 1), (-17, 64, 6.5, 7, 2, 6, .1, 0, 0), (-10, 67, 6, 7, 2, 9, .1, 0, 1), (-3.4, 69, 5.6, 7, 2, 7, .05, 0, 0), (12.6, 68, 6, 7, 2, 10, -.1, 0, 1), (19.4, 65, 6.4, 7, 2, 12, -.15, 0, 0), (27, 62, 7, 7, 2, 14, -.2, 0, 1),
            (-30, 84, 9, 8, 2, 13, .1, 0, 0), (-20, 88, 7, 8, 2, 15, .05, 0, 1), (-10, 90, 8, 8, 2, 16, 0, 0, 0), (0, 92, 7, 8, 2, 18, 0, 0, 1), (10, 91, 8, 8, 2, 17, 0, 0, 0), (21, 88, 7, 8, 2, 19, -.05, 0, 1), (32, 84, 9, 8, 2, 20, -.1, 0, 0)]
    for i, (x, y, w, d, f, sd, ry, sh, gf) in enumerate(rows): house(f'house_{i}', H, (x, y, gz(x, y)), w, d, f, sd, ry, bool(sh), bool(gf), scale=.86)
    # a slim clock tower far away
    g = Geo(); wl = facade('#cdb58e'); g.add(rbox(3.2, 3.2, 13, .12, 2, (2, 2, 6), off=(0, 6)).tf(loc=(0, 0, 4)), wl); g.add(rbox(3.7, 3.7, .35, .1, 2).tf(loc=(0, 0, 10.3)), M.paint('#e9dcc8', .6)); g.add(lathe([(2.5, 0), (1.9, .9), (1.2, 2.2), (.75, 3.6), (.35, 5.0), (.12, 6.0), (0, 6.3)], 8, smooth=0).tf(r=(0, 0, math.pi / 8), loc=(0, 0, 10.45)), roof('#5f5468')); g.add(lathe([(.95, .02), (.95, .10), (.82, .12), (0, .12)], 32).tf(r=(math.pi / 2, 0, 0), loc=(0, -1.58, 8.9)), M.glow('#ffe2ac', 1.6)); ink = M.paint('#3b3a4c')
    for a, L in ((-.6, .5), (2.2, .7)): g.add(rbox(.09, L, .05, .02, 1).tf(loc=(0, L / 2, 0)).tf(r=(math.pi / 2, 0, 0)).tf(r=(0, a, 0), loc=(0, -1.75, 8.9)), ink)
    g.obj('clock_tower', H, (6.4, 84, gz(6.4, 84)), ao=False)
    # hills
    g = Geo()
    for k, (yy, hh, c) in enumerate(((118, 2.6, '#6d6a92'), (128, 4.6, '#837ea6'))):
        xs = np.linspace(-110, 110, 120); top = hh + 1.6 * np.sin(xs * .05 + k * 2) + 1.1 * np.sin(xs * .11 + k) + .25 * np.sin(xs * .9); g.add(grid(np.stack([np.stack([xs, np.full(120, yy), np.full(120, -8.)], -1), np.stack([xs, np.full(120, yy), top], -1)], 1)), M.paint(c, .95, .1, 0))
    g.obj('hills', root, ao=False)
    # trees
    T = empty('trees', parent=root); parts['trees'] = T; ms = [tree_mesh('tree_a', T, 3, 8.6, 3.3, 6400, .20, .38), tree_mesh('tree_b', T, 8, 7.4, 3.6, 6000, .18, .66), tree_mesh('tree_c', T, 15, 9.2, 2.6, 5600, .17, .24)]; r = R(6)
    spots = [(-5.4, 17.0, 0, .98), (7.0, 17.5, 1, 1.02), (-10.5, 23, 1, 1.05), (11.5, 25, 2, 1.0), (-6.2, 31.5, 2, .86), (10.0, 35, 0, .92), (-14.5, 33, 0, 1.0), (17, 35, 1, 1.0), (-9.0, 43.5, 1, .72), (-.9, 57, 0, .72), (8.2, 59, 1, .72), (-14, 57, 2, .72), (-22, 40, 2, 1.0), (23, 38, 0, 1.0), (15.5, 57, 0, .75), (-6, 79, 1, .7), (8, 80, 2, .7), (-15, 77, 0, .7), (17, 78, 1, .7)]
    for i, (x, y, k, sc) in enumerate(spots):
        if i < 3 and spots[i][2] == i and False: pass
        instance(ms[k], f'tree_{i}', (x, y, gz(x, y)), (0, 0, r.uniform(0, 6)), sc * np.array([1, 1, r.uniform(.94, 1.06)]), T)
    for m in ms: m.location = (0, -400, -200)
    # leaves on the ground
    r = R(9); n = 15000; x = r.uniform(-26, 26, n); y = 8 + 44 * r.uniform(0, 1, n) ** .8; keep = (snoise(np.stack([x, y], -1), .16, 3) + .5 * snoise(np.stack([x, y], -1), .5, 4)) > r.uniform(-.9, .55, n); x, y = x[keep], y[keep]; leaves_mesh('ground_leaves', root, np.stack([x, y, ground_z(x, y) + .03], -1), r.uniform(.09, .17, len(x)), 5)
    # lanterns, bunting, a bench, hedges
    L = empty('lanterns', parent=root); parts['lanterns'] = L; lm = lantern('lantern_0', L, (0, 0, 0)); spots = [(-2.6, 25), (8.2, 28), (-1.0, 41.5), (9.2, 42.5), (1.2, 57), (9.0, 55)]; lm.location = (*spots[0], gz(*spots[0]))
    for i, (x, y) in enumerate(spots[1:]): instance(lm, f'lantern_{i + 1}', (x, y, gz(x, y)), parent=L)
    B = empty('street_bunting', parent=root); parts['street_bunting'] = B
    pennants('pennants_0', B, (-4.0, 45.6, gz(0, 46) + 5.2), (9.0, 45.2, gz(0, 46) + 5.0), 1.1, 26, 1, .60); pennants('pennants_1', B, (-2.6, 25, gz(-2.6, 25) + 3.9), (8.2, 28, gz(8.2, 28) + 3.9), .7, 20, 2, .48)
    g = Geo(); wd = M.wood('#6a4630', '#a8743f', .8)
    for k in range(3): g.add(rbox(1.7, .11, .04, .012, 2).tf(loc=(0, -.13 + .13 * k, .46)), wd); g.add(rbox(1.7, .035, .10, .012, 2).tf(loc=(0, .17 + .02 * k, .60 + .13 * k)), wd)
    for sx in (-.7, .7): g.add(sweep(spline([(sx, -.22, 0), (sx, -.20, .40), (sx, .10, .42), (sx, .20, .95)], 16), .025, 8), M.paint('#3b3a4c')); g.add(sweep([(sx, .12, .42), (sx, .22, 0)], .025, 8), M.paint('#3b3a4c'))
    b = g.obj('bench_0', root, (-3.9, 37.5, gz(-3.9, 37.5)), (0, 0, .2), 1.15, ao=False)
    # two skies on one big wall
    rs = STREET['sky_r']; a = np.linspace(math.radians(25), math.radians(155), 60); zz = np.linspace(-22, 105, 30); A, Z = np.meshgrid(a, zz, indexing='ij'); G = np.stack([rs * np.cos(A), rs * np.sin(A), Z], -1); uv = np.stack(np.meshgrid(np.linspace(1, 0, 60), np.linspace(0, 1, 30), indexing='ij'), -1)
    for k in ('dusk', 'night'): g = Geo(); g.add(grid(G, uv=uv), skymat(k)); o = g.obj('sky_' + k, root, ao=False); parts['sky_' + k] = o; o.visible_diffuse = False; o.visible_shadow = False
    return parts
