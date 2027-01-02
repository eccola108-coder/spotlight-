"""The living room: shell, window, curtains, sofa, table, cupboard, lamps."""
import math
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *

R = np.random.default_rng
RM = ROOM


def white(): return M.paint('#f4ead9')


SKIRT = [(0, 0), (.018, 0), (.020, .004), (.020, .075), (.017, .084), (.010, .090), (.008, .100), (.0, .104)]
RAIL = [(0, -.032), (.008, -.030), (.012, -.018), (.024, -.010), (.030, .002), (.028, .014), (.018, .019), (0, .020)]
CORN = [(0, -.13), (.012, -.128), (.016, -.112), (.022, -.100), (.050, -.062), (.085, -.036), (.100, -.026), (.112, -.022), (.116, -.008), (.116, 0)]


def _panels(g, p0, d, n, L, z0, z1, mat, w=.62):
    """row of raised panels on the dado, p0 start point, d direction along the wall, n normal into the room"""
    k = max(1, round(L / w)); s = L / k; d = np.array(d, float); n = np.array(n, float)
    MM = np.eye(4); MM[:3, 0] = d; MM[:3, 1] = (0, 0, 1); MM[:3, 2] = n
    if np.linalg.det(MM[:3, :3]) < 0: MM[:3, 0] *= -1
    for i in range(k):
        c = np.array(p0) + d * (i + .5) * s; m = MM.copy(); m[:3, 3] = (c[0], c[1], (z0 + z1) / 2)
        g.add(frame(s - .10, z1 - z0 - .10, [(0, .0), (.002, .006), (.008, .011), (.016, .011), (.022, .006), (.026, .0015), (.040, .0015), (.052, .007), (.056, .008)]).mat(m), mat)
        g.add(plane(s - .10 - .11, z1 - z0 - .10 - .11).tf(loc=(0, 0, .008)).mat(m), mat)


def shell(root):
    x0, x1, y0, y1, h, dz = RM['x0'], RM['x1'], RM['y0'], RM['y1'], RM['h'], RM['dado']; wp = M.wallpaper(); wh = white()
    wx0, wx1 = WIN['cx'] - WIN['w'] / 2, WIN['cx'] + WIN['w'] / 2; s, t = WIN['sill'], WIN['top']
    g = Geo(); uvw = lambda a, b, z0, z1, o: [(a + o, z0), (b + o, z0), (b + o, z1), (a + o, z1)]
    def back(a, b, z0, z1, m): g.add(quad((a, y1, z0), (b, y1, z0), (b, y1, z1), (a, y1, z1), uvw(a, b, z0, z1, 0)), m)
    back(x0, wx0, dz, h, wp); back(wx1, x1, dz, h, wp); back(wx0, wx1, t, h, wp); back(x0, wx0, 0, dz, wh); back(wx1, x1, 0, dz, wh); back(wx0, wx1, 0, s, wh)
    for x, sg in ((x0, 1), (x1, -1)):
        for a, b, m in ((0, dz, wh), (dz, h, wp)):
            q = [(x, y0, a), (x, y1, a), (x, y1, b), (x, y0, b)]; uv = [(y0 * -sg + .3, a), (y1 * -sg + .3, a), (y1 * -sg + .3, b), (y0 * -sg + .3, b)]
            if sg > 0: g.add(quad(*q, uv=uv), m)
            else: g.add(quad(*q[::-1], uv=uv[::-1]), m)
    g.obj('walls', root, ao=False)
    g = Geo(); g.add(quad((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)), M.parquet()); g.obj('floor', root, ao=False)
    g = Geo(); g.add(quad((x0, y1, h), (x1, y1, h), (x1, y0, h), (x0, y0, h)), M.plaster()); g.obj('ceiling', root, ao=False)
    g = Geo()
    for prof, z in ((SKIRT, 0), (RAIL, dz), (CORN, h)):
        segs = [((x0, y1, z), (x1, y1, z))] if prof is not RAIL else [((x0, y1, z), (wx0 - .08, y1, z)), ((wx1 + .08, y1, z), (x1, y1, z))]
        for a, b in segs: g.add(strip(a, b, prof, (0, -1, 0)), wh)
        g.add(strip((x0, y0, z), (x0, y1, z), prof, (1, 0, 0)), wh); g.add(strip((x1, y1, z), (x1, y0, z), prof, (-1, 0, 0)), wh)
    z0, z1 = .10, dz - .03
    _panels(g, (x0, y1, 0), (1, 0, 0), (0, -1, 0), wx0 - x0 - .08, z0, z1, wh); _panels(g, (wx1 + .08, y1, 0), (1, 0, 0), (0, -1, 0), x1 - wx1 - .08, z0, z1, wh)
    _panels(g, (x0, y0, 0), (0, 1, 0), (1, 0, 0), y1 - y0, z0, z1, wh); _panels(g, (x1, y0, 0), (0, 1, 0), (-1, 0, 0), y1 - y0, z0, z1, wh)
    g.obj('mouldings', root, ao=False)
    # ceiling rose
    g = Geo(); px, py, _ = PENDANT['loc'][0], PENDANT['loc'][1], 0
    g.add(lathe([(.30, 0), (.298, -.010), (.28, -.016), (.262, -.010), (.245, -.010), (.20, -.022), (.16, -.018), (.13, -.030), (.05, -.036), (0, -.036)][::-1], 72, smooth=50).tf(loc=(px, py, h)), wh)
    for k in range(16):
        a = k * TAU / 16; L = P.leaf_part(.075, .045, .0, .15, .006, 7, 9); g.add(orient_flat(L, (px + math.cos(a) * .17, py + math.sin(a) * .17, h - .020), a), wh)
    g.obj('ceiling_rose', root, ao=False)


def orient_flat(p, pos, a): return P.orient(p, pos, (math.cos(a), math.sin(a), 0), 0, (0, 0, -1))


def window(root):
    cx, w, s, t = WIN['cx'], WIN['w'], WIN['sill'], WIN['top']; y1 = RM['y1']; T = RM['wall_t']; x0, x1 = cx - w / 2, cx + w / 2; wh = white(); H = t - s; cz = (s + t) / 2
    g = Geo(); yo = y1 + T
    g.add(quad((x0, y1, s), (x0, yo, s), (x0, yo, t), (x0, y1, t)), wh); g.add(quad((x1, yo, s), (x1, y1, s), (x1, y1, t), (x1, yo, t)), wh); g.add(quad((x0, y1, t), (x0, yo, t), (x1, yo, t), (x1, y1, t)), wh)
    # casing on the wall: moulded boards
    prof = [(-.085, 0), (-.085, .016), (-.080, .022), (-.066, .024), (-.060, .019), (-.020, .016), (-.012, .020), (-.004, .020), (0, .014), (0, -.02)]
    for sg, x in ((-1, x0), (1, x1)): g.add(strip((x, y1, s - .0), (x, y1, t + .085), [(-d, z) for d, z in prof], (0, 0, 0), (0, 0, 0)) if 0 else _casing(x, sg, y1, s, t + .085, prof), wh)
    g.add(rbox(w + .20, .030, .098, .006).tf(loc=(cx, y1 - .012, t + .049)), wh); g.add(rbox(w + .25, .046, .026, .008, 3).tf(loc=(cx, y1 - .020, t + .108)), wh)
    # sill with a round nose, apron under it
    g.add(rbox(w + .26, .17 + T, .036, .015, 4).tf(loc=(cx, y1 + T / 2 - .085, s - .018)), wh); g.add(rbox(w + .12, .020, .07, .006).tf(loc=(cx, y1 - .010, s - .070)), wh)
    # outer frame and three sashes
    yf = y1 + T - .055; f = WIN['frame']
    for z in (s + f / 2, t - f / 2): g.add(rbox(w, .07, f, .010, 3).tf(loc=(cx, yf, z)), wh)
    for x in (x0 + f / 2, x1 - f / 2): g.add(rbox(f, .07, H, .010, 3).tf(loc=(x, yf, cz)), wh)
    iw = w - 2 * f; X = x0 + f; anchors = {}; panes = []
    for i, k in enumerate(WIN['panes']):
        pw = iw * k; a, b = X, X + pw; X = b; m = WIN['mull']; yy = yf - .012
        for x in (a + m / 2, b - m / 2): g.add(rbox(m - .002, .050, H - 2 * f, .011, 3).tf(loc=(x, yy, cz)), wh)
        for z in (s + f + m / 2, t - f - m / 2): g.add(rbox(pw - .002, .050, m, .011, 3).tf(loc=((a + b) / 2, yy, z)), wh)
        # glazing bead
        g.add(frame(pw - 2 * m + .004, H - 2 * f - 2 * m + .004, [(0, .022), (.004, .024), (.010, .018), (.012, .006)]).tf(r=(math.pi / 2, 0, 0), loc=((a + b) / 2, yy - .002, cz)), wh); panes.append((a + m, b - m))
    g.obj('window_frame', root)
    g = Geo(); br = M.metal(C['brass'], .28)
    for x in (panes[1][0] - .055, panes[1][1] + .055):
        g.add(rbox(.022, .008, .075, .004, 3).tf(loc=(x, yf - .040, 1.20)), br); g.add(sweep(spline([(x, yf - .042, 1.20), (x, yf - .066, 1.20), (x, yf - .072, 1.19), (x, yf - .074, 1.10)], 14), [.0075] * 9 + [.007, .0065, .006, .006, .0058], 10), br)
    g.obj('window_handles', root)
    g = Geo()
    for a, b in panes: g.add(quad((a - .01, yf, s + f), (b + .01, yf, s + f), (b + .01, yf, t - f), (a - .01, yf, t - f)), M.glass())
    gl = g.obj('window_glass', root, ao=False); gl.visible_shadow = False
    return dict(glass=(x0 + f, x1 - f, s + f + WIN['mull'], t - f - WIN['mull'], yf), panes=panes)


def _casing(x, sg, y1, z0, z1, prof):
    G = np.array([[(x - sg * d, y1 - z, zz) for d, z in prof] for zz in (z0, z1)]); return grid(G, flip=sg < 0)


def radiator(root):
    """old cast-iron ribs, painted many times, under the sill"""
    g = Geo(); wh = M.paint('#efe3cf', .32); cx = WIN['cx']; n = 17; y = RM['y1'] - .085; st = .062; x0 = cx - (n - 1) * st / 2; rib = None
    th = np.linspace(0, TAU, 20, endpoint=False); z = np.linspace(.085, .435, 20); u = (z - .085) / .35; W = .0235 * (1 - np.abs(2 * u - 1) ** 7) ** .4 * (1 - .22 * np.sin(u * math.pi) ** .5) + .001; D = .058 * (1 - np.abs(2 * u - 1) ** 6) ** .35 + .001
    for lob in (-1, 1):
        G = np.stack([np.stack([W * np.cos(a), lob * .030 + D * .52 * np.sin(a), z], -1) for a in th], 1); p = grid(G, closed_v=True, flip=True); rib = p if rib is None else join([rib, p])
    for k in range(n): g.add(rib.copy().tf(loc=(x0 + k * st, y, 0)), wh)
    for zz in (.118, .400): g.add(sweep([(x0 - .03, y, zz), (x0 + (n - 1) * st + .03, y, zz)], .021, 14), wh)
    for k in (1, n - 2): g.add(rbox(.03, .09, .10, .012, 3).tf(loc=(x0 + k * st, y, .05)), wh)
    X = x0 + (n - 1) * st; g.add(sweep(spline([(X, y, .118), (X + .10, y, .118), (X + .13, y, .10), (X + .13, y, .0)], 16), .0125, 10), wh); g.add(rbox(.05, .035, .035, .012, 3).tf(loc=(X + .055, y, .118)), M.metal(C['brass'], .3))
    return g.obj('radiator', root)


def _ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def curtains(root):
    cx, hw = WIN['cx'], WIN['w'] / 2; y = RM['y1'] - .115; zr = 2.315; br = M.metal(C['brass'], .3); g = Geo(); x0, x1 = cx - hw - .27, cx + hw + .27
    g.add(sweep([(x0, y, zr), (x1, y, zr)], .0125, 14), br); fin = [(0, 0), (.0125, .0), (.018, .006), (.013, .014), (.020, .026), (.026, .042), (.021, .058), (.010, .068), (.006, .076), (0, .082)]
    for sg, x in ((-1, x0), (1, x1)): g.add(lathe(fin, 24, smooth=26).tf(r=(0, sg * math.pi / 2, 0), loc=(x, y, zr)), br)
    for x in (x0 + .05, x1 - .05, cx): g.add(sweep(spline([(x, RM['y1'], zr - .03), (x, y + .03, zr - .035), (x, y, zr - .014)], 10), .007, 8), br)
    mt = M.print_cloth('curtain', .46, .45, .35, .16); objs = []; tie = M.cloth('honey', 420)
    for sg in (-1, 1):
        nu, nv = 200, 90; u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); z = .035 + (zr - .035 - .030) * V; Z = z
        zt = 1.02; k = np.exp(-((Z - zt) / .34) ** 2) * (Z > zt) + np.exp(-((Z - zt) / .55) ** 2) * (Z <= zt)
        wid = .47 - .30 * k; outer = cx + sg * (hw + .185); inner = outer - sg * wid       # hangs from the outer edge, gathered at the tie
        ph = U + .028 * np.sin(U * 9 + 1) + .02 * snoise(np.stack([U * 3, V * 2], -1), 1.0, 5 + sg); n = 8.5
        amp = (.027 + .010 * np.sin(U * 17)) * (.55 + .45 * (1 - _ss(.93, 1, V))) * (1 - .35 * k) * (1 + .5 * (1 - V) * .6)
        f = np.sin(ph * n * TAU); f = np.sign(f) * np.abs(f) ** .8; X = outer + (inner - outer) * (U + .012 * np.cos(ph * n * TAU) * (1 - .3 * k)); Y = y + amp * f + .012 * snoise(np.stack([U * 4, V * 5], -1), 1, 9) + .020 * k
        X += sg * .012 * np.sin(V * 5 + U * 3) * (1 - V); uv = np.stack([U * 1.35, V * 2.25], -1)
        g2 = Geo(); g2.add(sheet(np.stack([X, Y, Z], -1)[:: (1 if sg < 0 else -1)], .004, uv=uv), mt)
        # pinch-pleat heading and rings
        for i in range(8):
            xx = outer - sg * .47 * (i + .5) / 8; a = np.linspace(0, TAU, 20, endpoint=False); g2.add(sweep(np.stack([np.full(20, xx), y + np.cos(a) * .020, zr - .007 + np.sin(a) * .020], -1), .0028, 7, closed=True), br)
        # tie-back: a flat band round the gathered cloth, to a hook on the wall
        mid = (outer + cx + sg * (hw + .185) - sg * .17) / 2; a = np.linspace(0, TAU, 48, endpoint=False); cxx = outer - sg * .082; ring = np.stack([cxx + np.cos(a) * .104, y + .012 + np.sin(a) * .062, zt - .012 + .030 * np.cos(a) * sg], -1)
        g2.add(sweep(ring, 1, sec=[(.030 * math.cos(t), .0045 * math.sin(t)) for t in np.linspace(0, TAU, 12, endpoint=False)], closed=True, up=(0, 0, 1)), tie)
        for zz in (-.026, .026): g2.add(sweep(ring + [0, 0, zz], .0035, 6, closed=True), M.cloth('#f2dcae'))
        objs.append(g2.obj('curtain_' + ('left' if sg < 0 else 'right'), root))
    g.obj('curtain_rod', root); return objs


# ------------------------------------------------------------------ sofa
def sofa(root):
    """one soft wide body: plinth, two seat cushions, two back cushions, rolled arms with pleated fronts, turned feet"""
    o = empty('sofa', (SOFA['loc'][0], SOFA['loc'][1], 0), (0, 0, math.pi / 2), root); g = Geo(); L, D = SOFA['L'], SOFA['D']; v = M.velvet('#3d7a7e'); pip = M.cloth('#2c5f66', 420); hs = SOFA['seat']
    aw = .20; iw = L - 2 * aw   # local frame: x along, -y towards the sitter's view
    def puff(p, c, k, s):     # inflate big faces a little and wrinkle
        V = p.V; d = V - c; p.V = V + normals(p) * (k * (1 + .5 * fbm(V, 3.0, s)) + .0035 * fbm(V, 9, s + 5))[:, None] * np.clip(1.2 - np.abs(d) @ np.array([1.1, .3, .3]), .2, 1)[:, None]; return p
    g.add(rbox(L - .06, D - .10, .16, .035, 3, (8, 4, 2)).tf(loc=(0, .02, .20)), v)
    # back: one rolled shape from a side profile
    prof = spline([(.18, .14), (.27, .14), (.40, .16), (.455, .36), (.465, .62), (.455, .78), (.41, .85), (.34, .855), (.285, .81), (.262, .70), (.25, .45), (.20, .25)], 44, True)
    xs = np.linspace(-L / 2 + .05, L / 2 - .05, 40); e = np.clip((L / 2 - .05 - np.abs(xs)) / .05, 0, 1); rr = np.sqrt(1 - (1 - e) ** 2) * .06 - .06; c = prof.mean(0)
    G = np.stack([np.concatenate([np.full((len(prof), 1), x), c + (prof - c) * (1 + r_ * 1.4) + [[0, .022 * math.cos(x / L * math.pi * 2.0) * .6]] * (prof[:, 1:2] > .6)], 1) for x, r_ in zip(xs, rr)]); body = grid(G, closed_v=True, flip=False)
    caps = [grid(np.stack([G[i], G[i].mean(0) + (G[i] - G[i].mean(0)) * .5, np.repeat(G[i].mean(0)[None], len(prof), 0)]), closed_v=True, flip=(i == 0)) for i in (0, -1)]
    g.add(clean(join([body] + caps)), v)
    for sx in (-1, 1):       # back cushions, leaning
        p, seam = pillow(iw / 2 + .03, .47, .21, 30, 5, 3 + sx, .25); T = dict(r=(math.radians(90 + 12), 0, 0), loc=(sx * iw / 4, .175, hs + .245)); g.add(p.tf(**T), v); g.add(sweep(Part(seam, []).tf(**T).V, .0055, 7, closed=True), pip)
        q = rbox(iw / 2 - .004, .60, .165, .058, 4, (10, 10, 2)); q = puff(q, np.zeros(3), .014, 20 + sx); q.V[:, 2] += .014 * (1 - (q.V[:, 0] / (iw / 4)) ** 2) * (q.V[:, 2] > 0) - .012 * np.exp(-((q.V[:, 0] - .05 * sx) ** 2 + (q.V[:, 1] + .02) ** 2) / .03) * (q.V[:, 2] > 0)
        T = dict(loc=(sx * iw / 4, -.135, hs - .072)); g.add(q.tf(**T), v)
        for zz in (.052, -.052):
            a = np.linspace(0, TAU, 120, endpoint=False); hx, hy = iw / 4 - .002, .30; kx = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .16 * (hx + .010); ky = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .16 * (hy + .010); g.add(sweep(np.stack([kx + T['loc'][0], ky + T['loc'][1], np.full(120, zz + T['loc'][2] + .010 * (zz > 0))], -1), .0052, 7, closed=True), pip)
    # rolled arms
    for sx in (-1, 1):
        pr = spline([(.0, .13), (.085, .13), (.095, .28), (.088, .42), (.112, .50), (.104, .575), (.045, .622), (-.030, .615), (-.088, .560), (-.095, .490), (-.078, .42), (-.085, .28), (-.080, .13)], 48, True); ys = np.linspace(-.455, .40, 26); e = np.clip((ys + .455) / .045, 0, 1); rr = np.sqrt(1 - (1 - e) ** 2); c = pr.mean(0)
        G = np.stack([np.stack([sx * (L / 2 - .10) + sx * (c[0] + (pr[:, 0] - c[0]) * (.62 + .38 * r_)), np.full(len(pr), y), c[1] + (pr[:, 1] - c[1]) * (.72 + .28 * r_)], 1) for y, r_ in zip(ys, rr)]); g.add(clean(join([grid(G, closed_v=True, flip=sx < 0), grid(np.stack([G[0], G[0].mean(0) + (G[0] - G[0].mean(0)) * .55, np.repeat(G[0].mean(0)[None], 48, 0)]), closed_v=True, flip=sx > 0)])), v)
        ring = G[3].copy(); ring[:, 1] = -.437; g.add(sweep(ring, .0055, 7, closed=True), pip)
        g.add(lathe([(.017, 0), (.014, .004), (.006, .008), (0, .009)], 20).tf(r=(math.pi / 2, 0, 0), loc=(G[0][:, 0].mean(), -.456, .515)), pip)
    wd = M.wood('#5a3520', '#93582f', 2)
    for sx in (-1, 1):
        for y in (-.36, .36): g.add(lathe([(0, 0), (.018, 0), (.022, .006), (.019, .016), (.030, .045), (.038, .075), (.034, .100), (.024, .112), (.036, .122), (.036, .132), (0, .132)], 28, smooth=36).tf(loc=(sx * (L / 2 - .12), y, 0)), wd)
    g.obj('sofa_body', o)
    # cushions thrown on it
    for i, (kind, sz, loc, r, t) in enumerate((('star', .43, (.58, .015, hs + .215), (math.radians(70), .0, .22), .17), ('check', .38, (.36, -.075, hs + .185), (math.radians(64), .16, -.12), .15), ('flower', .42, (-.60, .00, hs + .21), (math.radians(68), -.10, -.28), .17))):
        g = Geo(); p, seam = pillow(sz, sz, t, 26, 3.0, 30 + i, .5); mt = M.print_cloth('cushion_' + kind, sz * .98); p.uv((.49 * sz, .49 * sz)); g.add(p, mt); g.add(sweep(seam, .0048, 7, closed=True), M.cloth({'star': '#8d3a55', 'check': '#a8506a', 'flower': '#f0d9b4'}[kind])); g.obj('cushion_' + kind, o, loc, r)
    # knitted throw over the arm
    g = Geo(); aw2 = L / 2 - .10; n = 60; path = spline([(-aw2 + .235, hs + .03), (-aw2 + .155, hs + .045), (-aw2 + .118, .545), (-aw2 + .040, .628), (-aw2 - .045, .628), (-aw2 - .108, .565), (-aw2 - .112, .46), (-aw2 - .108, .30), (-aw2 - .112, .20)], n); v_ = np.linspace(-.5, .5, 34); K = np.linspace(0, 1, n)
    G = np.zeros((n, 34, 3)); fold = .007 * np.sin(v_[None] * 23 + K[:, None] * 2.0) * (.4 + K[:, None]) + .005 * snoise(np.stack(np.meshgrid(K * 4, v_ * 6, indexing='ij'), -1), 1, 4); nx = np.gradient(path[:, 1]); nz = -np.gradient(path[:, 0]); nn = np.hypot(nx, nz); G[..., 0] = path[:, 0:1] + (nx / nn)[:, None] * (fold + .011) * -1 * -1; G[..., 2] = path[:, 1:2] + (nz / nn)[:, None] * (fold + .011) * -1 * -1
    G[..., 1] = -.10 + v_[None] * (.40 + .05 * np.sin(K[:, None] * 4)) + .012 * np.sin(K[:, None] * 9); g.add(sheet(G, .011), M.knit('#dcab5e', '#f0dfc2')); 
    for k in range(17): y = G[-1, int(k * 33 / 16)]; g.add(sweep([y, y + [-.004, .002 * math.sin(k * 3), -.03], y + [0, .004 * math.sin(k * 5), -.062]], [.0030, .0042, .0052], 7), M.cloth('#dcab5e'))
    g.obj('throw', o); return o


# ------------------------------------------------------------------ table and rug
def table(root, cloth='tablecloth'):
    """oval table: cloth with a soft edge and natural folds that open towards the hem; four turned legs under it"""
    o = empty('table', (TABLE['loc'][0], TABLE['loc'][1], 0), (0, 0, 0), root); g = Geo(); a, b, z = TABLE['a'], TABLE['b'], TABLE['z']; drop = TABLE['drop']
    nt = 420; th = np.linspace(0, TAU, nt, endpoint=False); ex = 2.35; c, s_ = np.cos(th), np.sin(th); Rx = a * np.sign(c) * np.abs(c) ** (2 / ex); Ry = b * np.sign(s_) * np.abs(s_) ** (2 / ex)
    E = np.stack([Rx, Ry], -1); d = np.linalg.norm(np.roll(E, -1, 0) - E, axis=1); arc = np.concatenate([[0], np.cumsum(d)]); tot = arc[-1]; q = np.linspace(0, tot, nt, endpoint=False); E = np.stack([np.interp(q, arc, np.append(E[:, k], E[0, k])) for k in range(2)], -1)
    T = np.roll(E, -1, 0) - np.roll(E, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True); N_ = np.stack([T[:, 1], -T[:, 0]], -1); ph = q / tot
    inner = [0, .3, .6, .8, .92, .98]; rows = []; uv = []
    for k in inner: rows.append(np.concatenate([E * k, np.full((nt, 1), z + .0015)], 1)); uv.append((.55 * k) * .0 + .02 + .5 * k)
    per = tot * 1.0; r_ = .012; m = 30
    for i in range(6): an = (i + 1) / 6 * math.pi / 2; rows.append(np.concatenate([E + N_ * r_ * math.sin(an), np.full((nt, 1), z + .0015 - r_ * (1 - math.cos(an)))], 1)); uv.append(.53 + .005 * i)
    nf = 17; w0 = np.sin(ph * TAU * nf + 1.5 * np.sin(ph * TAU * 3) + .9 * np.sin(ph * TAU * 7 + 1)); w1 = (np.sign(w0) * np.abs(w0) ** .75 - .25) * (.70 + .30 * np.sin(ph * TAU * 5 + 2)); cut = drop * (1 + .05 * np.sin(ph * TAU * 4 + .6))
    for i in range(1, m + 1):
        t = i / m; f = t ** .8; out = r_ + .034 * f + .046 * f * w1 + .010 * f * np.sin(ph * TAU * nf * 2 + 1) * t; rows.append(np.concatenate([E + N_ * out[:, None], (z - r_ - t * cut)[:, None]], 1)); uv.append(.56 + .44 * t)
    G = np.stack(rows); rep = round(tot / .55); UU, VV = np.meshgrid(np.array(uv), np.linspace(0, rep, nt + 1), indexing='ij'); mt = tablecloth_mat()
    g.add(clean(grid(G, closed_v=True, uv=np.stack([VV, 1 - UU], -1))), mt); G2 = G[6:].copy(); G2[..., :2] -= N_[None] * .0016; g.add(grid(G2, closed_v=True, uv=np.stack([VV, 1 - UU], -1)[6:], flip=True), mt)
    hem = G[-1]; g.add(sweep(hem, .0022, 6, closed=True), M.cloth('#f0dfc4')); g.obj('tablecloth', o)
    g = Geo(); w = M.wood('#7a4526', '#b87a42', 1.5); g.add(rbox(a * 1.5, b * 1.45, .045, .01).tf(loc=(0, 0, z - .045)), w)
    for sx in (-1, 1):
        for sy in (-1, 1): g.add(lathe([(0, 0), (.020, 0), (.024, .010), (.018, .03), (.024, .10), (.032, .22), (.036, .34), (.028, .44), (.022, .46), (.034, .475), (.034, .49), (.024, .505), (.034, .54), (.036, .66), (0, .66)], 28, smooth=60).tf(loc=(sx * a * .62, sy * b * .55, 0)), w)
    g.obj('table_legs', o); return o


@M.cached
def tablecloth_mat(name):
    s = M.N(name); v = s.uv(); c = s.img('tablecloth', v); w = s.noise(s.map(s.obj(), (1100,) * 3), 1, 1); n = s.noise(s.obj(), 3, 3); cr = s.noise(s.obj(), 9, 3, .6, .8)
    c = s.mix(s.rng(n, .3, .7), s.mix(1.0, c, (.88, .85, .86, 1), 'MULTIPLY'), c); nb = s.bump(w, .3, .0008, s.bump(cr, .16, .004)); b = s.pbr(c, .8, nb, sheen=.25, spec=.25); return s.done(s.mixs(.10, b, s.transl(c, nb)))


def rug(root):
    a, b = RUG['a'], RUG['b']; nt = 160; rs = np.concatenate([np.linspace(0, .9, 24), np.linspace(.93, 1, 8)]); th = np.linspace(0, TAU, nt, endpoint=False); U, T = np.meshgrid(rs, th, indexing='ij'); X, Y = U * np.cos(T) * a, U * np.sin(T) * b
    Z = .012 * (1 - U ** 18) + .0035 * (snoise(np.stack([X, Y], -1), 1.6, 3) + 1) * (U < .98) + .0005; G = np.stack([X, Y, Z], -1); uu, tt = np.meshgrid(rs, np.linspace(0, TAU, nt + 1), indexing='ij'); uv = np.stack([.5 + .5 * uu * np.cos(tt), .5 + .5 * uu * np.sin(tt)], -1)
    g = Geo(); g.add(clean(grid(G, closed_v=True, uv=uv)), M.rug()); r = R(4); mt = M.cloth('#ead3ac')
    for k in range(230):
        t = k / 230 * TAU; n = np.array([math.cos(t) * b, math.sin(t) * a]); n /= np.linalg.norm(n); p = np.array([math.cos(t) * a, math.sin(t) * b]); L = r.uniform(.045, .060); j = r.uniform(-.25, .25); d = np.array([n[0] * math.cos(j) - n[1] * math.sin(j), n[0] * math.sin(j) + n[1] * math.cos(j)]); g.add(sweep([(*(p - n * .004), .007), (*(p + d * L * .5), .0065), (*(p + d * L), .0035)], [.0026, .0034, .0042], 5), mt)
    return g.obj('rug', root, (RUG['loc'][0], RUG['loc'][1], .0))


# ------------------------------------------------------------------ cupboard
def cupboard(root):
    """painted dresser: base with three panelled doors and drawers, shelves with an arched top rail, turned side posts"""
    x0, x1, d, h, bh = CUP['x0'], CUP['x1'], CUP['d'], CUP['h'], CUP['base_h']; W = x1 - x0; y1 = RM['y1'] - .012; o = empty('cupboard', ((x0 + x1) / 2, y1, 0), (0, 0, 0), root); g = Geo(); body = M.paint('#5d8a86', .36, .07); ins = M.paint('#f0dcb8', .5); top = M.wood('#8d5a30', '#cf9a5e', 1.3); br = M.metal(C['brass'], .25); hw = W / 2
    g.add(rbox(W - .03, d - .03, .07, .008).tf(loc=(0, -d / 2 + .01, .040)), body); g.add(rbox(W, d, bh - .075, .010, 3).tf(loc=(0, -d / 2, .075 + (bh - .075) / 2)), body)
    g.add(rbox(W + .05, d + .035, .032, .013, 4).tf(loc=(0, -d / 2 - .010, bh + .014)), top); g.add(strip((-hw - .012, -d, .075), (hw + .012, -d, .075), [(0, -.02), (.010, -.018), (.014, -.006), (.008, .006), (.003, .012), (0, .016)], (0, -1, 0)), body)
    n = 3; cw = (W - .06) / n; yf = -d
    for i in range(n):
        cx = -hw + .03 + cw * (i + .5); m = np.eye(4); m[:3, 0] = (1, 0, 0); m[:3, 1] = (0, 0, 1); m[:3, 2] = (0, -1, 0)
        g.add(rbox(cw - .014, .020, .145, .006, 3).tf(loc=(cx, yf - .006, bh - .095)), body); g.add(frame(cw - .060, .095, [(0, 0), (.003, .004), (.008, .004), (.013, 0)]).mat(m).tf(loc=(cx, yf - .0158, bh - .095)), body)
        g.add(rbox(cw - .014, .020, .505, .006, 3).tf(loc=(cx, yf - .006, .360)), body)
        mp = m.copy(); mp[:3, 3] = (cx, yf - .0155, .360); pw, ph = cw - .10, .41; g.add(frame(pw, ph, [(0, 0), (.003, .006), (.010, .008), (.018, .003), (.022, .001), (.045, .001), (.060, .008), (.064, .009)]).mat(mp), body); g.add(plane(pw - .128, ph - .128).tf(loc=(0, 0, .009)).mat(mp), body)
        # a small painted flower on every door
        fl = Geo(); 
        for k in range(6): g.add(prism(np.array([(math.sin(math.pi * t) * .012 * sgn, t * .034) for sgn, ts in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9)[1:-1])) for t in ts]), .0016, .0005, 1).tf(r=(0, 0, k * TAU / 6), loc=(0, 0, .0105)).mat(mp), M.paint('#f0d3a6'))
        g.add(lathe([(.009, 0), (.007, .0025), (0, .003)], 14).tf(loc=(0, 0, .0105)).mat(mp), M.paint('honey'))
        kn = lathe([(.007, 0), (.006, .010), (.0135, .018), (.0155, .025), (.010, .031), (0, .032)], 20, smooth=20); g.add(kn.copy().tf(r=(math.pi / 2, 0, 0), loc=(cx, yf - .014, bh - .095)), br); g.add(kn.copy().tf(r=(math.pi / 2, 0, 0), loc=(cx + (cw / 2 - .032) * (1 if i == 0 else -1), yf - .014, .46)), br)
    # upper part
    du = .27; zt = h; z0 = bh + .03; uh = zt - z0
    g.add(rbox(W - .03, .012, uh, .003, 1).tf(loc=(0, -.008, z0 + uh / 2)), ins)
    for sx in (-1, 1): g.add(rbox(.028, du, uh, .007, 3).tf(loc=(sx * (hw - .028), -du / 2, z0 + uh / 2)), body); g.add(lathe([(0, 0), (.020, 0), (.022, .012), (.016, .03), (.019, .10), (.015, .20), (.019, .30), (.016, .37), (.022, .385), (.016, .40), (.019, .47), (.015, .57), (.019, .67), (.016, .74), (.022, .76), (.020, .78), (0, .78)], 20, smooth=60).tf(sc=(1, 1, (uh - .0) / .78), loc=(sx * (hw - .032), -du - .002, z0)), body)
    shelves = [z0 + .005, z0 + .365, z0 + .70, zt - .04]
    for z in shelves[1:3]: g.add(rbox(W - .07, du - .01, .020, .006, 3).tf(loc=(0, -du / 2, z)), body); g.add(strip((-hw + .05, -du + .004, z), (hw - .05, -du + .004, z), [(0, -.016), (.005, -.014), (.007, -.006), (.004, .004), (0, .010)], (0, -1, 0)), top)
    g.add(rbox(W + .02, du + .03, .035, .012, 3).tf(loc=(0, -du / 2 - .008, zt - .012)), body); g.add(rbox(W + .06, du + .055, .022, .010, 3).tf(loc=(0, -du / 2 - .012, zt + .016)), top)
    xs = np.linspace(-hw + .05, hw - .05, 90); u = np.linspace(-1, 1, 90); arch = zt - .035 - .030 - .050 * np.abs(np.sin(u * math.pi * 1.5)) ** .8 * 0 - .055 * (np.abs(u) ** 2.4) - .016 * np.cos(u * math.pi * 5) ** 2
    A = np.stack([xs, np.full(90, -du - .004), np.full(90, zt - .02)], -1); B = np.stack([xs, np.full(90, -du - .004), arch], -1); g.add(sheet(np.stack([A, A * .5 + B * .5, B], 1), .016), body)
    cb = g.obj('cupboard_body', o)
    # contents -----------------------------------------------------------
    g = Geo(); yb = -.02
    for i, x in enumerate((-.50, -.27, -.04)): P.plate_part(.105)  # standing plates on the top shelf
    for i, x in enumerate((-.47, -.225, .02, .265, .50)):
        q = Geo(); P.plate(q, .108, 0, rim=('rose', 'teal', 'honey', 'teal', 'rose')[i], col='#fff6ea')
        if i % 2 == 0:
            for k in range(6): q.add(lathe([(.014, 0), (.010, .0015), (0, .002)], 14).tf(loc=(math.cos(k * TAU / 6) * .022, math.sin(k * TAU / 6) * .022, .0080)), M.ceramic(('rose_l', 0, 'honey', 0, 'rose_l')[i]))
            q.add(lathe([(.010, 0), (.007, .002), (0, .0025)], 14).tf(loc=(0, 0, .0085)), M.ceramic('honey'))
        for p, mi in q.items: g.add(p.tf(r=(math.radians(80), 0, 0), loc=(x, yb - .035, shelves[2] + .120)), q.mats[mi])
    g.obj('shelf_plates', o)
    g = Geo(); P.book_row(g, -hw + .06, -.06, -.235, shelves[1] + .011, .30, 11, .18); P.book_row(g, .30, hw - .055, -.235, shelves[1] + .011, .27, 5, .18)
    g.obj('shelf_books', o)
    g = Geo(); P.teapot(g, (.12, -.14, shelves[1] + .010), math.radians(205), .78, '#b4506a'); g.obj('shelf_teapot', o)
    g = Geo(); z = bh + .031
    P.cup(g, (-.50, -.16, z), .9, rim='teal'); P.cup(g, (-.33, -.13, z), 2.4, rim='teal', tea=False); P.cup(g, (-.43, -.27, z), -.5, rim='teal', tea=False); 
    for k, (w, t, c) in enumerate(((.21, .032, '#54466f'), (.19, .026, '#c8893a'), (.17, .030, '#3f7f83'))): P.book(g, t, w * 1.25, w, c, (.0 + .105 * 1.2, -.27 + .012 * k, z + sum((.032, .026, .030)[:k]) + t / 2), (0, math.pi / 2, .06 * (k - 1)), 1 + k % 2, k)
    g.obj('cupboard_top_things', o)
    return o, dict(shelves=shelves, top=zt + .027, worktop=z)


def small_lamp(root, loc, name='cupboard_lamp', col='#a8475f'):
    """ceramic table lamp with a pleated shade"""
    o = empty(name + '_root', loc, parent=root); g = Geo()
    g.add(lathe([(0, 0), (.050, 0), (.053, .006), (.046, .014), (.030, .022), (.044, .045), (.058, .080), (.050, .118), (.026, .145), (.016, .158), (.018, .166), (.010, .172), (.009, .215), (0, .215)], 44, smooth=60), M.ceramic(col)); g.add(ring_(.0585, .082, .003), M.metal('brass')); g.obj(name + '_base', o)
    g = Geo(); P.pleated_shade(g, .118, .070, .135, .195, M.shade('#f2c98a', '#ffdf9e', 1.0), M.cloth('#c98a3c'), 32, .0025); s = g.obj(name + '_shade', o, ao=False); s.visible_shadow = False; return o


def ring_(r, z, w): return P.ring_part(r, z, w)


def floor_lamp(root):
    o = empty('floor_lamp_root', (LAMP['loc'][0], LAMP['loc'][1], 0), parent=root); g = Geo(); w = M.wood('#6b3d22', '#a8693a', 1.8)
    g.add(lathe([(0, 0), (.150, 0), (.156, .008), (.150, .020), (.120, .030), (.070, .040), (.040, .060), (.026, .085), (.034, .105), (.022, .125), (.020, .30), (.030, .50), (.022, .62), (.030, .64), (.020, .66), (.018, .90), (.026, 1.05), (.018, 1.18), (.026, 1.20), (.012, 1.22), (.011, 1.42), (0, 1.42)], 40, smooth=130), w); g.obj('floor_lamp_stand', o)
    g = Geo(); P.pleated_shade(g, .235, .125, .27, 1.27, M.shade('#f2c98a', '#ffdf9e', 1.0), M.cloth('#b9733a'), 44, .004, .012); P.fringe(g, .236, 1.272, M.cloth('#c98a3c'), 110, .05)
    s = g.obj('floor_lamp_shade', o, ao=False); s.visible_shadow = False; return o


def pendant(root):
    """silk shade with a scalloped edge and fringe above the table"""
    o = empty('pendant_root', (PENDANT['loc'][0], PENDANT['loc'][1], 0), parent=root); z = PENDANT['z']; g = Geo(); mt = M.shade('#eeb473', '#ffd48c', 1.0); n = 12 * 16; a = np.linspace(0, TAU, n, endpoint=False); pr = spline([(.27, 0), (.262, .05), (.225, .115), (.155, .165), (.075, .205), (.055, .235)], 22); U, A = np.meshgrid(np.arange(22), a, indexing='ij')
    sc = np.abs(np.cos(A * 6)) ; r = pr[U, 0] * (1 - .045 * (1 - sc ** .6) * np.sin(np.clip(pr[U, 1] / .235, 0, 1) * math.pi) ** .6); Z = z + pr[U, 1] - .020 * sc ** .8 * np.exp(-pr[U, 1] / .03); G = np.stack([r * np.cos(A), r * np.sin(A), Z], -1); u2, v2 = np.meshgrid(pr[:, 1] / .235, np.linspace(0, 1, n + 1), indexing='ij'); g.add(grid(G, closed_v=True, uv=np.stack([v2, u2], -1), flip=True), mt)
    e = G[0]; g.add(sweep(e, .005, 6, closed=True), M.cloth('#b9733a'))
    for k in range(0, n, 1): g.add(sweep([e[k], e[k] + [0, 0, -.02], e[k] + [0, 0, -.045]], [.0016, .0022, .0028], 5), M.cloth('#c98a3c'))
    for k in range(12): ang = (k + .5) * TAU / 12; rib = np.stack([pr[:, 0] * .962 * np.cos(ang), pr[:, 0] * .962 * np.sin(ang), z + pr[:, 1]], -1); g.add(sweep(rib, .003, 6), M.cloth('#b9733a'))
    s = g.obj('pendant_shade', o, ao=False); s.visible_shadow = False
    g = Geo(); g.add(lathe([(.056, z + .232), (.058, z + .240), (.040, z + .262), (.016, z + .280), (.010, z + .30), (0, z + .30)], 30, smooth=24), M.metal('brass')); g.add(sweep([(0, 0, z + .29), (0, 0, RM['h'] - .03)], .0045, 8), M.cloth('#7a4526')); g.obj('pendant_cord', o); return o


def low_bookcase(root):
    """low shelf on the right wall"""
    o = empty('bookcase', (RM['x1'] - .012, -.55, 0), (0, 0, -math.pi / 2), root); g = Geo(); w = M.wood('#7d4c28', '#bd8449', 1.4); W, D, H = 1.25, .30, .78
    g.add(rbox(W, D, .028, .010, 3).tf(loc=(0, -D / 2, H)), w); g.add(rbox(W - .04, .012, H - .06, .002).tf(loc=(0, -.01, H / 2)), w)
    for x in (-W / 2 + .03, 0, W / 2 - .03): g.add(rbox(.024, D - .02, H - .04, .006, 2).tf(loc=(x, -D / 2, H / 2)), w)
    for z in (.07, .42): g.add(rbox(W - .06, D - .03, .022, .005, 2).tf(loc=(0, -D / 2, z)), w)
    g.add(rbox(W - .03, D - .04, .05, .006).tf(loc=(0, -D / 2 + .01, .028)), w); g.obj('bookcase_body', o); g = Geo()
    P.book_row(g, -W / 2 + .05, -.02, -.26, .432, .29, 21, .2); P.book_row(g, .02, W / 2 - .20, -.26, .432, .27, 22, .2); P.book_row(g, -W / 2 + .05, -.20, -.26, .082, .28, 23, .2); P.book_row(g, .02, W / 2 - .05, -.26, .082, .29, 24, .2); g.obj('bookcase_books', o)
    return o


def sill_things(root):
    s = WIN['sill']; y = RM['y1'] + .03; cx = WIN['cx']; o = empty('sill_things', (cx, y, s), parent=root); P.plant('geranium', 'geranium', o, (-.80, -.01, 0), 1.0, 3, 'orange'); P.plant('ivy_pot', 'ivy', o, (.93, -.03, 0), .72, 5, 'teal'); return o


def wall_calendar(root):
    """thick pad of pages on a card with a spiral at the top, hanging on a nail; the picture is on UV 0..1"""
    w, h = CAL['w'], CAL['h']; o = empty('calendar', (CAL['cx'], RM['y1'] - .002, CAL['cz']), (math.pi / 2, 0, 0), root); g = Geo(); g.add(rbox(w + .012, h + .016, .004, .0018, 2).tf(loc=(0, 0, .003)), M.paper('#9a6a48', transl=0))
    for k in range(4): g.add(rbox(w + .002 - k * .0006, h - .002 - k * .001, .0014, .0005, 1).tf(loc=(.0004 * k, -.002, .0062 + .0014 * k)), M.paper('#f6ecd9', transl=0))
    nu, nv = 24, 30; u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); Z = .0120 + .016 * np.clip((.25 - V) / .25, 0, 1) ** 2 * (.35 + .65 * U ** 2) + .0015 * np.sin(U * 6) * (1 - V)
    g.add(sheet(np.stack([(U - .5) * w, (V - .5) * h - .002, Z], -1), .0006, uv=np.stack([U, V], -1)), M.picture('calendar', .6))
    for k in range(22):
        x = -w / 2 + .012 + k * (w - .024) / 21; a = np.linspace(-.4, TAU - .9, 16); g.add(sweep(np.stack([np.full(16, x), h / 2 - .002 + np.cos(a) * .0085, .008 + np.sin(a) * .0085], -1), .0011, 6), M.metal('#8d8378', .3))
    g.add(sweep(spline([(-.05, h / 2 + .006, .008), (-.02, h / 2 + .035, .006), (0, h / 2 + .048, .005), (.02, h / 2 + .035, .006), (.05, h / 2 + .006, .008)], 24), .0013, 6), M.metal('#8d8378', .3)); g.add(lathe([(.006, 0), (.006, .004), (.0035, .006), (0, .0068)], 14).tf(loc=(0, h / 2 + .050, .0)), M.metal('brass'))
    g.obj('calendar_page', o); return o


def pictures(root):
    x0, x1, y1 = RM['x0'], RM['x1'], RM['y1']; L = (math.pi / 2, 0, math.pi / 2); Rr = (math.pi / 2, 0, -math.pi / 2)
    o = empty('pictures', parent=root)
    P.framed('pic_sea', 'sea', .66, .50, o, (x0, -.62, 1.58), L); P.framed('pic_jug', 'jug', .40, .48, o, (x0, .05, 1.60), L, 'brass'); P.framed('pic_hills', 'hills', .44, .34, o, (x0, .58, 1.50), L)
    P.framed('pic_hills2', 'hills', .74, .56, o, (x1, -.75, 1.55), Rr); P.framed('pic_back', 'jug', .34, .42, o, (-2.52, y1, 1.86), (math.pi / 2, 0, 0), 'brass')
    P.clock(o, (x1 - .0, .30, 1.72), Rr); return o


def build(root):
    """everything that is always there; returns named parts"""
    parts = {}; shell(root); win = window(root); parts['radiator'] = radiator(root); parts['curtains'] = empty('curtains', parent=root); curtains(parts['curtains'])
    parts['sofa'] = sofa(root); parts['rug'] = rug(root); parts['table'] = table(root)
    tx, ty = TABLE['loc']; ch = empty('chairs', parent=root); parts['chairs'] = ch
    for i, (x, y, r, pad) in enumerate(((tx - 1.10, ty + .02, math.radians(84), 'cushion_flower'), (tx + 1.10, ty - .02, math.radians(-98), 'cushion_flower'), (tx - .42, ty + .80, math.radians(-4), 'cushion_flower'), (tx + .44, ty + .82, math.radians(7), 'cushion_flower'))): parts[f'chair_{i}'] = P.chair(f'chair_{i}', ch, (x, y, 0), r, pad)
    parts['cupboard'], ci = cupboard(root); parts['cupboard_lamp'] = small_lamp(parts['cupboard'], (.50, -.20, CUP['base_h'] + .031)); parts['floor_lamp'] = floor_lamp(root); parts['pendant'] = pendant(root); parts['bookcase'] = low_bookcase(root)
    P.plant('ficus', 'ficus', parts['bookcase'], (.42, -.15, .794), 1.0, 2, 'rose'); parts['sill_things'] = sill_things(root); parts['calendar'] = wall_calendar(root); parts['pictures'] = pictures(root); return parts, win, ci
