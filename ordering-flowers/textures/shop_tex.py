"""shop_tex.py - all textures of the shop shell (oak table, plaster, stone floor, painted window, sill).

    /home/user/of-work/venv/bin/python -I textures/shop_tex.py [oak_top oak_frame plaster floor window sill]

Raw material: CC0 scans from Poly Haven and ambientCG (see LICENCES.md; fetched into /home/user/of-work/dl by this
script when missing).  Nothing is used as downloaded: every board gets its own crop, flip and scale, shading is
flattened, colours are regraded, and relief, wear, water, knife and dirt layers are computed here in real metres on
the exact atlas rectangles of blender/shop_shell.py.  Output: /home/user/of-work/build/tex/<set>_{color,normal,orm}.png
Colour = sRGB, normal = OpenGL (+Y), orm = AO / roughness / metalness (linear).
"""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'blender'))
import numpy as np, cv2
from scipy import ndimage as ndi
import shop_shell as S
from shop_shell import vnoise, fbm, smooth
cv2.setNumThreads(2)
DL = '/home/user/of-work/dl'; TEX = S.TEX; os.makedirs(TEX, exist_ok=True)
SRC = {'oak_wood_planks': ('4k', ['Diffuse', 'nor_gl', 'Rough']), 'plastered_wall_04': ('2k', ['Diffuse', 'nor_gl']),
       'beige_wall_001': ('2k', ['Diffuse', 'nor_gl']), 'scuffed_cement': ('2k', ['Diffuse', 'nor_gl', 'Rough'])}

def fetch():
    for a, (res, maps) in SRC.items():
        d = f'{DL}/{a}'; os.makedirs(d, exist_ok=True); info = None
        for m in maps:
            sfx = {'Diffuse': 'diff', 'nor_gl': 'nor_gl', 'Rough': 'rough'}[m]; o = f'{d}/{a}_{sfx}_{res}.jpg'
            if os.path.exists(o): continue
            info = info or json.loads(subprocess.check_output(['curl', '-s', f'https://api.polyhaven.com/files/{a}']))
            subprocess.check_call(['curl', '-sf', '-o', o, info[m][res]['jpg']['url']])

def lin(x): x = np.asarray(x, np.float32); return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4).astype(np.float32)
def srgb(x): x = np.clip(np.asarray(x, np.float32), 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)
def hexl(h): return lin(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)
LUM = np.array([.2126, .7152, .0722], np.float32)
_c = {}
def load(a, kind):
    k = (a, kind)
    if k not in _c:
        res = SRC[a][0]; im = cv2.imread(f'{DL}/{a}/{a}_{kind}_{res}.jpg', cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255
        if kind == 'diff': im = lin(im)
        if kind == 'nor_gl': n = im * 2 - 1; n[..., 2] = np.maximum(n[..., 2], .2); im = np.dstack([-n[..., 0] / n[..., 2], -n[..., 1] / n[..., 2]])   # slopes dh/dx, dh/dy(up)
        if kind == 'rough': im = im[..., 0]
        _c[k] = im
    return _c[k]
def dither(x, bits=8, seed=1):
    r = np.random.default_rng(seed).random(x.shape, dtype=np.float32) - .5; return np.clip(np.round(x * 255 + r), 0, 255).astype(np.uint8)
def save(name, col, slope, ao, rough, metal, extra_ao=None):
    """arrays with v up; written flipped"""
    n = np.dstack([-slope[..., 0], -slope[..., 1], np.ones(slope.shape[:2], np.float32)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    cv2.imwrite(f'{TEX}/{name}_color.png', dither(srgb(col))[::-1, :, ::-1]); cv2.imwrite(f'{TEX}/{name}_normal.png', dither(n * .5 + .5, seed=2)[::-1, :, ::-1])
    orm = np.dstack([ao, rough, np.broadcast_to(metal, ao.shape)]); cv2.imwrite(f'{TEX}/{name}_orm.png', dither(orm, seed=3)[::-1, :, ::-1])
    m = col.reshape(-1, 3).mean(0); print(name, col.shape, 'mean sRGB', (srgb(m) * 255).round())

def gauss(x, su, sv): return cv2.GaussianBlur(x, (0, 0), sigmaX=max(su, .01), sigmaY=max(sv, .01), borderType=cv2.BORDER_REPLICATE)
def grad(h, du, dv): return np.dstack([np.gradient(h, 1 / du, axis=1), np.gradient(h, 1 / dv, axis=0)]).astype(np.float32)
def ao_from_h(h, du, dv, scales=(.0008, .002, .005), k=(700, 420, 220)):
    """cavities: how far a point lies below its surroundings"""
    o = 0
    for r, q in zip(scales, k): o = o + np.clip(gauss(h, r * du, r * dv) - h, 0, None) * q
    return np.exp(-o)
def bil(im, x, y):
    """bilinear lookup at scattered points"""
    x0, y0 = x.astype(int), y.astype(int); fx, fy = (x - x0)[:, None], (y - y0)[:, None]; x1, y1 = (x0 + 1) % im.shape[1], (y0 + 1) % im.shape[0]
    return (im[y0, x0] * (1 - fx) + im[y0, x1] * fx) * (1 - fy) + (im[y1, x0] * (1 - fx) + im[y1, x1] * fx) * fy
def under(a, b, m): return a * (1 - m[..., None]) + b * m[..., None]
def down(x, k): return cv2.resize(x, (x.shape[1] // k, x.shape[0] // k), interpolation=cv2.INTER_AREA)

# ---------------------------------------------------------------------------------------------- oak
# usable solid boards inside the scan (pixel rows of the 4k image, seams trimmed)
OAK = {'quiet': (1918, 2244), 'bold': (3466, 3808), 'cath': (2272, 2574), 'knot': (968, 1246), 'fine': (1598, 1892), 'flame': (1270, 1572), 'sap': (650, 944), 'plain': (2594, 2850), 'mid': (2882, 3132), 'knots': (3154, 3444)}
OAK_DARK = None
def oak_flat():
    """oak scan with its uneven exposure and shading taken out: log detail and chroma detail around 1"""
    global OAK_DARK
    if OAK_DARK is None:
        d = load('oak_wood_planks', 'diff'); s = cv2.resize(d, (512, 512), interpolation=cv2.INTER_AREA); s = np.dstack([ndi.gaussian_filter(s[..., c], 26, mode='wrap') for c in range(3)])
        lo = cv2.resize(s, (4096, 4096), interpolation=cv2.INTER_CUBIC); m = d.reshape(-1, 3).mean(0); OAK_DARK = d / (lo ** .75 * m ** .25)
    return OAK_DARK
def oak_sample(board, u, f, scale, off, fh=False, fv=False, ppm=3413.):
    """u metres along, f 0..1 across -> (relative colour, slopes, roughness)"""
    y0, y1 = OAK[board]; sx = np.mod((-u if fh else u) / scale * ppm + off, 4096).astype(np.float32); sy = (y0 + (f if fv else 1 - f) * (y1 - y0)).astype(np.float32)
    k = dict(interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); c = cv2.remap(oak_flat(), sx, sy, **k); n = cv2.remap(load('oak_wood_planks', 'nor_gl'), sx, sy, **k).copy(); r = cv2.remap(load('oak_wood_planks', 'rough'), sx, sy, **k)
    if fh: n[..., 0] *= -1
    if fv: n[..., 1] *= -1
    return c, n, r
def grade(c, target, contrast=1.0, sat=1.0):
    """relative colour -> palette colour. dark grain goes to a neutral brown instead of red"""
    l = np.maximum(c @ LUM, 1e-3)[..., None]; ch = c / l; ch = ch ** (0.55 * sat); return target * (l ** contrast) * ch

def endgrain(a, b, seed, spacing=.0027):
    """sawn end of a flat-sawn board: annual rings round a pith below the board, pores, rays, radial checks. a,b metres"""
    g = np.random.default_rng(900 + seed); pa, pb = g.uniform(-.03, .03), -g.uniform(.05, .11) * (1 if g.random() < .7 else -1)
    da, db = a - pa, b - pb; r = np.hypot(da, db); th = np.arctan2(da, db); r = r + .0016 * (fbm(a / .03, b / .03, 910 + seed, 3) - .5) * 2
    ph = r / spacing + 1.4 * (vnoise(r / .012, 0 * r, 911 + seed) - .5); f = ph - np.floor(ph)
    ring = np.exp(-(f / .22) ** 2) + .5 * np.exp(-((1 - f) / .06) ** 2); pores = (vnoise(a / .00035, b / .00035, 912) > .62) * ring
    ray = smooth(.75, .95, vnoise(th / .010, r / .02, 913 + seed)); chk = 0
    for _ in range(3): t0 = g.uniform(-.5, .5) * .9; r0, r1 = sorted(g.uniform(abs(pb) - .02, abs(pb) + .03, 2)); chk = np.maximum(chk, np.exp(-((th - t0) * r / .00035) ** 2) * smooth(r0, r0 + .004, r) * (1 - smooth(r1, r1 + .006, r)))
    c = np.ones(a.shape + (3,), np.float32) * (1 - .30 * ring - .22 * pores + .10 * ray)[..., None]; h = -.00006 * ring - .00010 * pores - .0008 * chk
    return c * (1 - .75 * chk)[..., None], h.astype(np.float32)

HONEY = hexl('#B78F61')
def _table():
    """work life of the table in plan coordinates (x, y; the front face continues below y=-0.40)"""
    g = np.random.default_rng(20261)
    # vase / bucket rings: x, y, radius, line width, arc start, arc length, strength, kind
    rings = [(.235, -.105, .056, .0030, .6, 4.9, .62, 'tannin'), (-.36, .055, .083, .0036, 2.0, 4.6, .72, 'tannin'), (-.43, .085, .083, .0032, 4.4, 3.0, .45, 'tannin'), (.60, .17, .071, .0032, 1.0, 5.4, .62, 'tannin'),
             (-.62, -.17, .046, .0026, 3.0, 5.6, .45, 'blush'), (.02, .20, .060, .0030, 0.4, 3.6, .30, 'tannin'), (.72, -.20, .040, .0024, 5.0, 4.0, .30, 'blush')]
    wet = [(.165, -.045, .0475)]
    cuts = []
    for k in range(74):       # stems are cut on the bare wood left of the middle, right-handed, mostly across the grain
        cx, cy = g.normal(-.30, .16), g.normal(-.19, .062); a = np.deg2rad(g.normal(64, 15)); l = np.clip(g.gamma(3.0, .014), .012, .11); cuts.append((cx, cy, a, l, g.uniform(.4, 1.0) ** 1.6, g.uniform(-.5, .5)))
    for k in range(16): cx, cy = g.uniform(-.85, .85), g.uniform(-.36, .3); cuts.append((cx, cy, g.uniform(0, 3.14), g.uniform(.01, .05), g.uniform(.2, .5), 0))
    dents = [(g.uniform(-.92, .92), g.uniform(-.39, .38) if g.random() < .6 else g.uniform(-.40, -.36), g.uniform(.0015, .0062), g.uniform(.00012, .00055), g.uniform(.6, 1.0), g.uniform(0, 3.1)) for _ in range(46)]
    edge = [(-.71, .020, .0030), (-.40, .009, .0016), (-.08, .031, .0024), (.17, .008, .0014), (.335, .016, .0034), (.58, .012, .0018), (.815, .026, .0027), (.665, .006, .0018), (-.55, .007, .0020), (-.905, .012, .0032), (.925, .010, .0026)]
    drops = [(.165 + g.normal(0, .075), -.045 + g.normal(0, .055), g.uniform(.0011, .0042)) for _ in range(26)]
    dark = [(-.30, -.16, .16, .10, .30), (.42, .10, .10, .06, .22), (-.75, .20, .12, .07, .25), (.12, -.30, .10, .04, .18)]
    from types import SimpleNamespace
    return SimpleNamespace(rings=rings, wet=wet, cuts=cuts, dents=dents, edge=edge, drops=drops, dark=dark)
Table = _table()

def oak_top():
    B, rect, W, H = S.pack_uv0()['oak_top']; T = Table; SSU, SSV = 2, 2
    col = np.zeros((H, W, 3), np.float32) + HONEY * .3; slo = np.zeros((H, W, 2), np.float32); ao = np.ones((H, W), np.float32); rou = np.full((H, W), .6, np.float32); low = np.zeros((H, W), np.float32)
    # source board, scale along, offset, flips, tone, warmth, contrast
    pick = [('quiet', 1.42, 300, 0, 0, 1.00, 0.00, 1.08), ('bold', 1.30, 2900, 1, 0, .90, -.02, .92), ('flame', 1.44, 700, 0, 1, 1.07, .015, 1.0), ('fine', 1.36, 2250, 1, 1, .94, -.01, 1.05), ('knot', 1.50, 150, 0, 0, 1.03, .02, .95), ('cath', 1.38, 3300, 1, 0, .88, 0.0, .95)]
    for i, m in enumerate(B):
        x0, y0, du, dv = rect[(m.name, 's')]; pad = 6; c0, r0 = int(np.floor(x0)) - pad, int(np.floor(y0)) - pad; c1, r1 = int(np.ceil(x0 + m.Lu * du)) + pad, int(np.ceil(y0 + m.S * dv)) + pad
        U, V = np.meshgrid((np.arange((c1 - c0) * SSU) + .5) / SSU + c0, (np.arange((r1 - r0) * SSV) + .5) / SSV + r0); u = (U - x0) / du - m.Lu / 2; s = np.clip((V - y0) / dv, 0, m.S)
        X = np.clip(u, -m.L / 2, m.L / 2) + m.o[0]; uu, ss = du * SSU, dv * SSV
        ps, pp, pn = m.prof['s'], m.prof['p'], m.prof['n']; ya = np.interp(s, ps, pp[:, 0]); za = np.interp(s, ps, pp[:, 1])       # board coordinates
        first, last = i == 0, i == len(B) - 1
        ka, kb = np.argmax(pn[:, 1] > .999), len(ps) - 1 - np.argmax(pn[::-1, 1] > .999); sa, sb = ps[ka], ps[kb]; Y = m.o[1] + pp[ka, 0] + (s - sa)      # unfolded table coordinate
        top = smooth(sa - .004, sa, s) * (1 - smooth(sb, sb + .004, s)); f = np.clip((ya + m.w / 2) / m.w, 0, 1)
        src, sc, off, fh, fv, tone, warm, con = pick[i]
        wv = .0016 * (fbm(X / .35, 0 * X + i * 3.3, 60, 2) - .5) / m.w                                                                # the saw never followed the grain exactly
        c, n, r = oak_sample(src, u, np.clip(f * .985 + .0075 + wv, 0, 1), sc, off, fh, fv)
        cs, nsd, rs = oak_sample('plain' if i % 2 else 'mid', u + .37 * i, np.clip((s if first else m.S - s) / .10 % 1, 0, 1), 1.2, 900 * i + 500, i % 2 == 0, False)      # sides show another cut
        side = 1 - smooth(sa - .0035, sa - .0005, s) * (1 - smooth(sb + .0005, sb + .0035, s)); c = under(c, cs, side); n = under(n, nsd, side); r = r * (1 - side) + rs * side
        # ---- relief in metres
        h = np.zeros_like(X, np.float32); L = c @ LUM
        dirt = np.zeros_like(h); shine = np.zeros_like(h); pale = np.zeros_like(h); wetm = np.zeros_like(h); tann = np.zeros_like(h)
        h += .00022 * (fbm(X / .24, Y / .045, 61 + i, 3) - .5)                                                                      # scrubbed waves
        h += .00005 * np.clip(gauss(L.astype(np.float32), 1.2, 1.2) - 1, -.5, .3)                                                     # earlywood stands a little lower
        def box(xc, yc, rr):
            ax = (np.abs(X[0] - xc) < rr).nonzero()[0]; ay = (np.abs(Y[:, 0] - yc) < rr).nonzero()[0]
            return (slice(ay[0], ay[-1] + 1), slice(ax[0], ax[-1] + 1)) if len(ax) and len(ay) else None
        for (cx, cy, rd, dp, el, an) in T.dents:
            b = box(cx, cy, rd * 4)
            if b: xx, yy = X[b] - cx, Y[b] - cy; p, q = xx * np.cos(an) + yy * np.sin(an), -xx * np.sin(an) + yy * np.cos(an); d = np.sqrt(p * p + (q / el) ** 2) / rd; h[b] += -dp * np.exp(-d ** 2.4 * .9) + .16 * dp * np.exp(-((d - 1.55) / .35) ** 2); shine[b] = np.maximum(shine[b], .5 * np.exp(-d ** 2)); dirt[b] = np.maximum(dirt[b], .30 * np.exp(-((d - .75) / .4) ** 2))
        cutm = np.zeros_like(h)
        for (cx, cy, an, ln, st, bend) in T.cuts:
            b = box(cx, cy, ln * .6)
            if b:
                xx, yy = X[b] - cx, Y[b] - cy; p, q = xx * np.cos(an) + yy * np.sin(an), -xx * np.sin(an) + yy * np.cos(an); q = q - bend * p * p * 2; w = .00022 + .00016 * st; t = np.clip(1 - (np.abs(p) / (ln / 2)) ** 2, 0, 1) ** .6 * (np.abs(p) < ln / 2)
                g_ = np.exp(-(q / w) ** 2) * t; h[b] -= .00030 * st * g_; cutm[b] = np.maximum(cutm[b], g_ * st); h[b] += .00006 * st * np.exp(-((np.abs(q) - 2.6 * w) / w) ** 2) * t
        dirt = np.maximum(dirt, cutm * .8)
        rubl = np.zeros_like(h)
        if first or last:                                                                                                           # the arris where aprons, buckets and arms rub: softened, polished, a little paler
            se = (.5 * (np.interp(.7071, pn[:ka + 1, 1], ps[:ka + 1]) + sa) - .002) if first else sb + .004; q = (s - se) / .0065; soft = smooth(.38, .72, fbm(X / .16, 0 * X + 3 + i, 88, 3)); fr = fbm(X / .016, Y / .006, 89, 3)
            h -= (.0004 + .0013 * soft) * np.exp(-q * q) * (.75 + .5 * fr); rubl = np.exp(-(q * 1.35) ** 2) * smooth(.30, .62, fr * .6 + soft * .45)
            low_ = np.exp(-((s - (sa - .043)) / .004) ** 2) if first else 0; h -= .0010 * low_ * smooth(.5, .8, fbm(X / .03, 0 * X + 8, 87, 3)); dirt = np.maximum(dirt, .30 * low_ * (.4 + fr))
        if first:
            for (cx, wd, dp) in T.edge:                                                                                              # knocks on the front edge
                b = (slice(None), (np.abs(X[0] - cx) < wd * 2.5).nonzero()[0])
                if len(b[1]):
                    b = (slice(None), slice(b[1][0], b[1][-1] + 1)); se = .5 * (np.interp(.7071, pn[:ka + 1, 1], ps[:ka + 1]) + sa) - .002; q = (s[b] - se) / (.0055 + dp * 1.4); p = (X[b] - cx) / wd
                    g_ = np.exp(-(np.abs(p) ** 2.6) - q * q) * (.8 + .5 * vnoise(X[b] / .003, Y[b] / .0016, 62)); h[b] -= dp * 1.0 * g_; dirt[b] = np.maximum(dirt[b], .35 * smooth(.15, .5, g_) * (1 - smooth(.6, 1, g_))); shine[b] = np.maximum(shine[b], .4 * g_)
        # ---- edges at the gaps
        eg = np.minimum(np.where(first, 9, s - (sa - .0035)), np.where(last, 9, (sb + .0035) - s)); eg = np.clip(eg, -.02, 9)
        nz = fbm(X / .022, Y / .004 + 9 * i, 63, 3); gapd = np.exp(-np.clip(eg, 0, None) / (.0010 + .0030 * nz ** 2)) ; dirt = np.maximum(dirt, .70 * gapd)
        h -= .00055 * smooth(.62, .80, fbm(X / .035, Y / .012 + 31 * i, 64, 3)) * np.exp(-np.clip(eg, 0, None) / .0022)                 # splinters missing at the gap
        deep = (1 - smooth(-.0075, -.0004, eg)) if not (first and last) else 0
        # ---- drying cracks along the grain, from the ends
        for (ib, sg, y00, ln, wd, sd) in ((3, 1, .012, .235, .00072, 1), (1, -1, -.021, .13, .00050, 2), (4, -1, .035, .085, .00040, 3), (0, 1, .030, .060, .00032, 4)):
            if ib == i:
                e = m.L / 2 - sg * u; yc = y00 + .0060 * (fbm(u / .055, 0 * u + sd * 7, 65, 4) - .5) + .010 * (vnoise(u / .16, 0 * u + sd, 66) - .5); t = np.clip(1 - e / ln, 0, 1); w = wd * (.25 + .75 * t) * (.65 + .7 * vnoise(u / .008, 0 * u + sd, 67)) * (t > 0) * smooth(0, .06, t) + 1e-6
                g_ = np.exp(-np.abs((ya - yc) / w) ** 2.2) * (t > 0); h -= .0016 * g_ * smooth(0, .25, t); dirt = np.maximum(dirt, 1.05 * g_); dirt = np.maximum(dirt, .28 * np.exp(-np.abs(ya - yc) / .0018) * t * (t > 0))
        # ---- oak plugs over the screws, two per board above the legs and one in the middle
        plug = np.zeros_like(h)
        for px in (-.808, .806, -.012):
            for py in ((-.030, .032) if abs(px) > .1 else (.004,)):
                qx, qy = X - (px + .0021 * np.sin(i * 2.3 + py * 90)), ya - (py + .0016 * np.cos(i * 1.7)); d = np.hypot(qx, qy); R = .0068; b = d < R * 1.5
                if b.any():
                    plug = np.maximum(plug, smooth(R, R - .0005, d)); ln_ = np.exp(-((d - R) / .00028) ** 2); h -= .00035 * ln_ * (.4 + .9 * vnoise(np.arctan2(qy, qx) * 2 + 9 * i, 0 * d, 68)); dirt = np.maximum(dirt, .72 * ln_ * (.45 + .7 * vnoise(np.arctan2(qy, qx) * 1.7 + 5 * i, 0 * d, 69)))
        if plug.any():
            cp, _, _ = oak_sample('plain', Y * .9 + .2 * i, np.clip((X / .09) % 1, 0, 1), .8, 200 + 777 * i); c = under(c, cp * (.90 - .05 * (i % 3)), plug)
        # ---- water
        for (cx, cy, R, wd, a0, al, st, kd) in T.rings:
            b = box(cx, cy, R * 1.25)
            if not b: continue
            xx, yy = X[b] - cx, Y[b] - cy; an = np.mod(np.arctan2(yy, xx) - a0, 2 * np.pi); d = np.hypot(xx, yy) - R * (1 + .012 * np.sin(3 * an + cx * 40)); w = wd * (.5 + 1.1 * vnoise(an * 3.2, 0 * an + R * 90, 70))
            arc = smooth(0, .5, an) * (1 - smooth(al - .7, al, an)); g_ = (np.exp(-np.abs(d / w) ** 2.4) * .75 + .55 * np.exp(-((d + w * .9) / (.35 * w)) ** 2)) * arc * (.55 + .75 * fbm(xx / .012, yy / .008, 71, 3)); fill = .10 * smooth(.004, -.01, d) * arc
            if kd == 'tannin': tann[b] = np.maximum(tann[b], st * np.clip(g_ + fill, 0, 1))
            else: pale[b] = np.maximum(pale[b], st * np.clip(g_, 0, 1))
        for (cx, cy, R) in T.wet:                                                                                                     # the ring a vase left a minute ago
            b = box(cx, cy, R * 1.6)
            if b:
                xx, yy = X[b] - cx, Y[b] - cy; an = np.arctan2(yy, xx); d = np.hypot(xx, yy) - R; w = .0021 + .0036 * smooth(.35, .8, vnoise(an * 2.2 + 11, 0 * an, 72)) + .0008 * vnoise(an * 9, 0 * an, 73); dd = d + .0009 * (fbm(xx / .006, yy / .003, 74, 2) - .5)
                gate = smooth(.10, .20, vnoise(an * 1.5 + 7.3, 0 * an + 3, 75) + .5 * np.cos(an + 2.2) ** 2); wetm[b] = np.maximum(wetm[b], smooth(w * 1.12, w * .82, np.abs(dd)) * gate); blob = np.hypot(xx - .034, yy + .044) / (.0085 * (1 + .4 * np.sin(2 * np.arctan2(yy + .044, xx - .034) + 1))); wetm[b] = np.maximum(wetm[b], smooth(1.08, .9, blob))
        for (cx, cy, R) in T.drops:
            b = box(cx, cy, R * 3)
            if b: d = np.hypot((X[b] - cx) * .92, Y[b] - cy) / R; wetm[b] = np.maximum(wetm[b], smooth(1.05, .85, d)); tann[b] = np.maximum(tann[b], .12 * smooth(1.8, 1.0, d))
        for (cx, cy, rx, ry, st) in T.dark:
            d = np.hypot((X - cx) / rx, (Y - cy) / ry) + .9 * (fbm(X / .07, Y / .04, 76, 4) - .5); tann = np.maximum(tann, st * .75 * smooth(1.0, .45, d) + st * .5 * np.exp(-((d - .92) / .07) ** 2))
        spl = smooth(.80, .86, vnoise(X / .0032, Y / .0030, 77)) * smooth(.55, .75, fbm(X / .16, Y / .12, 78, 3)); tann = np.maximum(tann, .22 * spl)
        # ---- wear zones
        Yc = np.clip(Y, -.45, .45); hand = np.exp(-((Yc + .405) / .055) ** 2) * (.7 + .5 * fbm(X / .3, Y / .05, 79, 2)); hand = np.clip(hand, 0, 1)
        scrub = smooth(.42, .66, fbm(X / .42 + 3, Y / .15, 80, 4) + .10 * np.exp(-((Yc + .08) / .2) ** 2)) * top * (1 - hand)
        ex = np.minimum(m.L / 2 - np.abs(u), 9); endw = np.exp(-ex / .035) * .6
        # ---- colour
        C = grade(c, HONEY * tone * np.array([1 + warm, 1, 1 - 2 * warm], np.float32), con * 1.30)
        l = (C @ LUM)[..., None]
        C = under(C, (l * np.array([1.08, 1.0, .82], np.float32) * .42 + C * .62) * 1.06, .55 * scrub)                             # dry, washed-out zones: paler and greyer
        C = C * (1 - .17 * hand[..., None] * np.array([.55, .9, 1.25], np.float32)) * (1 - .10 * endw[..., None])                      # oiled by hands and sleeves
        cloud = fbm(X / .30, Y / .16, 81 + i, 4) - .5; C *= (1 + .20 * cloud[..., None] * np.array([.85, 1, 1.2], np.float32))
        pore = np.clip(1 - gauss(L.astype(np.float32), .7, .7), 0, .5); C *= (1 - .55 * pore[..., None] * (.6 + .6 * scrub[..., None]))                      # dirt sits in the open pores
        C = under(C, C * np.array([.50, .47, .47], np.float32), np.clip(tann * 1.05, 0, .85)); C = under(C, C * .72 + np.array([.30, .27, .22], np.float32) * .42, np.clip(pale, 0, .7))
        C = under(C, HONEY * np.array([.115, .105, .11], np.float32), np.clip(dirt, 0, .94)); C = under(C, HONEY * np.array([.05, .045, .045], np.float32), np.clip(deep, 0, 1) if np.ndim(deep) else np.zeros_like(h))
        wetz = np.clip(wetm + .35 * gauss(wetm.astype(np.float32), 3, 5), 0, 1); C = C * (1 - wetz[..., None] * np.array([.40, .47, .55], np.float32))
        C = C * (1 + .34 * rubl[..., None] * np.array([1, .98, .90], np.float32))
        # ---- roughness
        R = .67 + .30 * (r - r.mean()) + .10 * scrub - .24 * hand - .10 * shine - .12 * rubl + .10 * dirt + .10 * pore + .07 * (fbm(X / .11, Y / .03, 85 + i, 4) - .5) * 2 - .05 * tann + .05 * pale
        smear = smooth(.55, .8, fbm(X / .20 + Y / .5, Y / .05 - X / .9, 86, 3)); R -= .07 * smear * (1 - scrub); R = np.clip(R, .34, .90); R = R * (1 - wetm) + .085 * wetm
        # ---- normal: scan pores + own relief; water levels the pores and bulges at its rim
        hw = h + .00022 * gauss(wetm.astype(np.float32), 1.5, 2.6); sl = grad(hw.astype(np.float32), uu, ss); amp = (.62 + .35 * scrub - .30 * hand) * (1 - .85 * wetm); sl = sl + n * amp[..., None]
        a_ = ao_from_h(h.astype(np.float32), uu, ss); a_ *= 1 - .60 * np.exp(-np.clip(eg, 0, None) / .0016) * (0 if first and last else 1); a_ = np.clip(a_, .08, 1)
        if np.ndim(deep): a_ = a_ * (1 - .85 * deep)
        k = (SSU, SSV); dn = lambda z: cv2.resize(z.astype(np.float32), (c1 - c0, r1 - r0), interpolation=cv2.INTER_AREA)
        yy0, xx0 = max(r0, 0), max(c0, 0); tgt = (slice(yy0, min(r1, H)), slice(xx0, min(c1, W))); sr = (slice(yy0 - r0, min(r1, H) - r0), slice(xx0 - c0, min(c1, W) - c0))
        col[tgt] = dn(C)[sr]; slo[tgt] = dn(sl)[sr]; ao[tgt] = dn(a_)[sr]; rou[tgt] = dn(R)[sr]; low[tgt] = dn(gauss(h.astype(np.float32), .0045 * uu, .0016 * ss))[sr]
    for i, m in enumerate(B):                                                                                                         # end grain
        for e in (0, 1):
            x0, y0, du, dv = rect[(m.name, f'c{e}')]; w, hh = m.capsize(); c0, r0 = int(x0) - 5, int(y0) - 5; c1, r1 = int(np.ceil(x0 + w * du)) + 5, int(np.ceil(y0 + hh * dv)) + 5
            U, V = np.meshgrid((np.arange((c1 - c0) * 3) + .5) / 3 + c0, (np.arange((r1 - r0) * 3) + .5) / 3 + r0); a = np.clip((U - x0) / du, 0, w) - w / 2; b = np.clip((V - y0) / dv, 0, hh) - hh
            ce, he = endgrain(a * (1 if e else -1), b, i * 2 if e else i * 2 + 1); saw = fbm(a / .02 + b / .0013, b / .0009 - a / .06, 92, 2) - .5
            ed = np.minimum.reduce([w / 2 - np.abs(a), -b, b + hh]); C = HONEY * np.array([.60, .52, .46], np.float32) * ce * (1 + .16 * saw[..., None]) * (1 + .22 * (fbm(a / .03, b / .015, 93 + i, 3)[..., None] - .5)) * (1 - .25 * np.exp(-ed / .0025)[..., None])
            sl = grad((he + .00005 * saw).astype(np.float32), du * 3, dv * 3); a_ = ao_from_h(he, du * 3, dv * 3)
            t = (slice(r0, r1), slice(c0, c1)); col[t] = down(C.astype(np.float32), 3); slo[t] = down(sl, 3) * .8; ao[t] = down(a_.astype(np.float32), 3); rou[t] = down((.70 + .08 * saw).astype(np.float32), 3)
    np.savez_compressed(TEX + '/_table_height.npz', low=low, shape=np.array([W, H]), sill_low=np.load(TEX + '/_sill_height.npy') if os.path.exists(TEX + '/_sill_height.npy') else np.zeros((512, 1024), np.float32))
    save('oak_top', col, slo, ao, rou, 0.0)

# ---------------------------------------------------------------------------------------------- frame
def strips(set_name):
    """iterate over the member islands of an atlas: member, island key, pixel window, local metric grids (supersampled)"""
    M, rect, W, H = S.pack_uv0()[set_name]; SS = 3
    for m in M:
        for key, (w, h) in [('s', (m.Lu, m.S))] + [(c, m.capsize()) for k, c in enumerate(('c0', 'c1')) if m.caps[k]]:
            x0, y0, du, dv = rect[(m.name, key)]; p = 3; c0, r0 = max(int(x0) - p, 0), max(int(y0) - p, 0); c1, r1 = min(int(np.ceil(x0 + w * du)) + p, W), min(int(np.ceil(y0 + h * dv)) + p, H)
            U, V = np.meshgrid((np.arange((c1 - c0) * SS) + .5) / SS + c0, (np.arange((r1 - r0) * SS) + .5) / SS + r0); u, s = np.clip((U - x0) / du, 0, w), np.clip((V - y0) / dv, 0, h)
            def put(img, val, t=(slice(r0, r1), slice(c0, c1))): img[t] = down(np.asarray(val, np.float32), SS)
            yield m, key, u, s, du * SS, dv * SS, put
def faces(m, s):
    """face number and position 0..1 across that face, plus distance to the nearest rounded edge"""
    n, ps = m.prof['n'], m.prof['s']; ang = np.unwrap(np.arctan2(n[:, 1], n[:, 0])); flat = np.abs(np.diff(ang)) < 1e-6; e = []; i = 0
    while i < len(flat):
        if flat[i]:
            j = i
            while j + 1 < len(flat) and flat[j + 1]: j += 1
            e.append((ps[i], ps[j + 1])); i = j + 1
        else: i += 1
    fid = np.zeros(s.shape, int); f = np.zeros(s.shape); d = np.full(s.shape, 9.0)
    b = [.5 * (e[k][1] + e[k + 1][0]) for k in range(len(e) - 1)]
    for k, (a0, a1) in enumerate(e):
        lo = -1 if k == 0 else b[k - 1]; hi = 9 if k == len(e) - 1 else b[k]; q = (s >= lo) & (s < hi); fid[q] = k; f[q] = (s[q] - max(lo, 0)) / (min(hi, ps[-1]) - max(lo, 0))
    for x in b: d = np.minimum(d, np.abs(s - x))
    return fid, np.clip(f, 0, 1), d

def oak_frame():
    W = H = 1024; col = np.zeros((H, W, 3), np.float32) + HONEY * .4; slo = np.zeros((H, W, 2), np.float32); ao = np.ones((H, W), np.float32); rou = np.full((H, W), .6, np.float32); names = ['quiet', 'fine', 'plain', 'flame', 'mid', 'cath', 'bold', 'sap']
    for m, key, u, s, du, dv, put in strips('oak_frame'):
        g = np.random.default_rng(300 + m.seed); tone = g.uniform(.80, .97) * .90
        if key != 's':
            w, hh = m.capsize(); ce, he = endgrain(u - w / 2, s - hh, 30 + m.seed); C = HONEY * np.array([.58, .50, .44], np.float32) * ce * tone; put(col, C); put(slo, grad(he, du, dv) * .7); put(rou, np.full(u.shape, .7)); continue
        if m.kind == 'peg':
            ce, he = endgrain(u, s, 60 + m.seed); put(col, HONEY * np.array([.50, .43, .37], np.float32) * ce); put(slo, grad(he, du, dv)); put(rou, np.full(u.shape, .6)); continue
        fid, f, d = faces(m, s); c = np.zeros(u.shape + (3,), np.float32); n = np.zeros(u.shape + (2,), np.float32); r = np.zeros(u.shape, np.float32)
        for k in np.unique(fid):
            q = fid == k; nm = names[g.integers(len(names))]; fw = 1.0; a = .5 * (1 - fw) * g.random(); ci, ni, ri = oak_sample(nm, u, a + f * fw, 1.10, g.uniform(0, 4096), g.random() < .5, g.random() < .5); c[q] = ci[q]; n[q] = ni[q]; r[q] = ri[q]
        x = u - m.Lu / 2; z = u if m.kind == 'leg' else np.full(u.shape, .5); h = .0003 * (fbm(u / .15, s / .03 + m.seed, 101, 3) - .5); e = np.exp(-d / .0035)
        nick = smooth(.60, .78, fbm(u / .018 + m.seed, s / .006, 102, 3)) * np.exp(-d / .004); h = h - .0007 * nick
        C = grade(c, HONEY * tone * np.array([1.0, .975, .955], np.float32), 1.05); rub = smooth(.35, .7, fbm(u / .08, s / .02 + m.seed * 3, 103, 3)) * e; C = C * (1 + .28 * rub[..., None]) * (1 + .22 * (fbm(u / .18, s / .07 + m.seed, 104, 3)[..., None] - .5))
        L = c @ LUM; C *= 1 - .5 * np.clip(1 - L, 0, .5)[..., None]
        dirt = np.zeros(u.shape)
        if m.kind == 'leg':                                                                                                           # feet: mopped a thousand times
            wob = .02 * (fbm(s / .03, u / .05, 105, 3) - .5); t = 1 - smooth(.015, .085, z + wob); C = C * (1 - .42 * t[..., None] * np.array([.8, .92, 1.0], np.float32)); tide = np.exp(-((z + wob - .082) / .004) ** 2) * .30; C *= (1 - tide)[..., None]; dirt = np.maximum(dirt, .5 * np.exp(-z / .006)); dirt = np.maximum(dirt, .35 * np.exp(-np.abs(z - (S.TOP_Z - S.TOP_T)) / .012))
        en = np.minimum(u, m.Lu - u); dirt = np.maximum(dirt, (.45 if m.kind != 'leg' else 0) * np.exp(-en / .007)); C = under(C, HONEY * .10, np.clip(dirt + .55 * nick * .4, 0, .9))
        put(col, C); put(slo, grad(h.astype(np.float32), du, dv) + n * .6); put(ao, ao_from_h(h.astype(np.float32), du, dv)); put(rou, np.clip(.60 + .3 * (r - .5) - .10 * rub + .12 * dirt, .38, .85))
    save('oak_frame', col, slo, ao, rou, 0.0)

# ---------------------------------------------------------------------------------------------- plaster
def tileable(im, o=.16):
    """crop -> tile: cross-fade the borders with the wrapped continuation"""
    H, W = im.shape[:2]; oh, ow = int(H * o), int(W * o); a = im.astype(np.float32); h, w = H - oh, W - ow; r = a[:h, :w].copy(); t = np.linspace(0, 1, ow, dtype=np.float32); t = t * t * (3 - 2 * t); t = t.reshape((1, -1) + (1,) * (a.ndim - 2)); r2 = a[:, :w].copy(); r2[:, :ow] = a[:, :ow] * t + a[:, w:] * (1 - t)
    r = r2[:h].copy(); t = np.linspace(0, 1, oh, dtype=np.float32); t = (t * t * (3 - 2 * t)).reshape((-1, 1) + (1,) * (a.ndim - 2)); r[:oh] = r2[:oh] * t + r2[h:] * (1 - t); return r
def crop_m(a, kind, x, y, size, out, full, res=2048):
    """square crop in metres of a scan `full` metres wide -> tile of `out` px that covers size metres"""
    im = load(a, kind); k = res / full; n = int(size / (1 - .16) * k); yy, xx = np.mod(int(y * k) + np.arange(n), res), np.mod(int(x * k) + np.arange(n), res); return cv2.resize(tileable(im[np.ix_(yy, xx)]), (out, out), interpolation=cv2.INTER_AREA if size * k > out else cv2.INTER_CUBIC)

def plaster():
    N = 2048; size = S.TILE; q = (np.arange(N) + .5) / N; X, Y = np.meshgrid(q, q); per = lambda f: (f, f); F = lambda f, sd, o=4: fbm(X * f, Y * f, sd, o, per=(f, f))
    big = crop_m('plastered_wall_04', 'nor_gl', .3, .15, size, N, 3.2); fine = crop_m('beige_wall_001', 'nor_gl', .5, .6, size, N, 3.0); cb = crop_m('plastered_wall_04', 'diff', .3, .15, size, N, 3.2) @ LUM; cf = crop_m('beige_wall_001', 'diff', .5, .6, size, N, 3.0) @ LUM
    big, fine, cb, cf = [z[::-1] for z in (big, fine, cb, cf)]; px = N / size
    # trowel strokes: overlapping arcs of the float, their raised edges caught by grazing light
    g = np.random.default_rng(77); h = np.zeros((N, N), np.float32); pol = np.zeros((N, N), np.float32)
    for k in range(46):
        cx, cy, R, a0, da, wd, st = g.random() * size, g.random() * size, g.uniform(.35, .9), g.uniform(0, 6.28), g.uniform(.35, .8), g.uniform(.06, .11), g.uniform(.3, 1)
        dx = (X * size - cx - R * np.cos(a0) + size / 2) % size - size / 2 + R * np.cos(a0); dy = (Y * size - cy - R * np.sin(a0) + size / 2) % size - size / 2 + R * np.sin(a0); r = np.hypot(dx, dy); an = (np.arctan2(dy, dx) - a0 + np.pi) % (2 * np.pi) - np.pi
        t = (r - R) / wd; m = smooth(1, .2, np.abs(an) / da) * (np.abs(t) < 1.3); h += st * m * (.00022 * smooth(-1.05, -.9, t) * (1 - smooth(.0, 1.0, t)) + .00016 * np.exp(-((t - .97) / .05) ** 2)); pol = np.maximum(pol, m * st * smooth(-1, -.6, t) * smooth(1, .2, t))
    h = gauss(h, 2.0, 2.0)
    # hairline cracks: borders of a warped cellular field, only here and there
    P = g.random((9, 2)); wx, wy = X + .035 * (F(6, 201) - .5), Y + .035 * (F(6, 202) - .5); D = np.stack([np.hypot((wx - a + .5) % 1 - .5, (wy - b + .5) % 1 - .5) for a, b in P]); D.partition(1, axis=0); cr = (D[1] - D[0]) * size
    mask = smooth(.64, .74, F(3, 203, 3)); crack = .45 * np.exp(-(cr / .00055) ** 2) * mask; h -= .0004 * crack
    pits = smooth(.90, .94, vnoise(X * 330, Y * 330, 204, (330, 330)) * .6 + .4 * F(5, 205)) ; h -= .00025 * gauss(pits.astype(np.float32), 1, 1)
    sl = big * 1.25 + fine * .42 + grad(h, px, px) * 1.0
    base = np.array([.800, .768, .688], np.float32); cl = F(4, 206, 5) - .5; dcb = cb / cb.mean() - 1; dcf = cf / cf.mean() - 1
    C = base * (1 + .16 * np.clip(dcb, -.3, .3) + .55 * np.clip(dcf, -.2, .2) + .030 * cl - .012 * pol)[..., None]; w = (F(3, 207, 4) - .5)[..., None]; C = C * (1 + w * np.array([.010, 0, -.040], np.float32))
    C = C * (1 - .26 * crack[..., None]) * (1 - .22 * pits[..., None]); C = np.minimum(C, .90)
    ro = np.clip(.88 - .09 * gauss(pol, 14, 14) * (.4 + 1.2 * F(6, 209)) + .10 * (F(9, 208) - .5), .55, .95); a_ = ao_from_h(h, px, px, k=(400, 200, 90)); r = lambda z: cv2.resize(z.astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA)
    save('plaster', r(C), r(sl), r(a_), r(ro), 0.0)

def floor():
    N = 2048; size = S.FTILE; q = (np.arange(N) + .5) / N * size; X, Y = np.meshgrid(q, q); px = N / size; g = np.random.default_rng(55); F = lambda f, sd, o=4: fbm(X / size * f, Y / size * f, sd, o, per=(f, f))
    wx = X + .010 * (F(9, 301) - .5) + .004 * (F(40, 303) - .5); wy = (Y + .010 * (F(9, 302) - .5) + .004 * (F(40, 304) - .5)) % size
    rows = np.array([.46, .38, .54, .42, .60]); rows = rows / rows.sum() * size; yb = np.concatenate([[0], np.cumsum(rows)]); d = np.full((N, N), 9., np.float32); idn = np.zeros((N, N), int); tone = []; k = 0
    dif = load('scuffed_cement', 'diff'); nor = load('scuffed_cement', 'nor_gl'); C = np.zeros((N, N, 3), np.float32); sl = np.zeros((N, N, 2), np.float32); mean = dif.reshape(-1, 3).mean(0)
    base = hexl('#C6BBA8')
    for j in range(5):
        ws = []
        while sum(ws) < size - .35: ws.append(g.uniform(.42, .85))
        ws = np.array(ws); ws = ws / ws.sum() * size; xb = np.concatenate([[0], np.cumsum(ws)]) ; o = g.uniform(0, size); xx = (wx + o) % size; ry = (wy >= yb[j]) & (wy < yb[j + 1])
        for i in range(len(ws)):
            q_ = ry & (xx >= xb[i]) & (xx < xb[i + 1]); e = np.minimum.reduce([xx[q_] - xb[i], xb[i + 1] - xx[q_], wy[q_] - yb[j], yb[j + 1] - wy[q_]]); d[q_] = e; ox, oy = g.integers(0, 2048, 2); sc = 2048 / 1.62 * .9; rot = g.random() < .5
            a, b = (X[q_] * sc + ox, Y[q_] * sc + oy) if not rot else (Y[q_] * sc + ox, X[q_] * sc + oy); a = (a % 2047).astype(np.float32); b = (b % 2047).astype(np.float32); cc = bil(dif, a, b) / mean; nn = bil(nor, a, b)
            tn = g.uniform(.82, 1.12) * np.array([1 + g.uniform(-.02, .03), 1, 1 - g.uniform(-.03, .06)]); C[q_] = base * cc ** 1.25 * tn; sl[q_] = nn * .8 + np.array([g.normal(0, .006), g.normal(0, .006)]); k += 1
    e = d + .0035 * (F(60, 305, 3) - .5); h = -.0042 * (1 - smooth(.004, .0105, e)); joint = 1 - smooth(.0040, .0062, e); C = C * (1 - .30 * np.exp(-np.clip(e - .005, 0, 9) / .008))[..., None]
    C = under(C, hexl('#8d8069') * (.75 + .5 * F(120, 306, 3))[..., None], joint); C *= (1 + .30 * (F(5, 307, 5) - .5))[..., None]; sl = sl * (1 - .5 * joint[..., None]) + grad(gauss(h.astype(np.float32), 1, 1), px, px)
    ro = np.clip(.60 - .10 * smooth(.0, .06, d) + .25 * joint + .2 * (F(12, 308) - .5), .35, .92); a_ = ao_from_h(h.astype(np.float32), px, px, (.002, .005, .012), (120, 80, 40)); r = lambda z: cv2.resize(z.astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA)
    save('floor', r(C), r(sl), r(a_), r(ro), 0.0)

# ---------------------------------------------------------------------------------------------- paint
PAINT = '#C8CCB4'
def paint(u, s, seed, hv=1.0):
    """brush-painted wood: colour factor, height, roughness"""
    st = fbm(u / .16, s / .0016 + seed * 13, 401, 3) - .5; st2 = fbm(u / .30, s / .0042 + seed * 5, 402, 2) - .5; cl = fbm(u / .16, s / .05 + seed, 403, 3) - .5
    return 1 + .035 * st + .05 * cl, (.00009 * st + .00010 * st2 + .00006 * (fbm(u / .012, s / .008, 404, 2) - .5)) * hv, .46 + .10 * st + .10 * cl
def window():
    W = H = 1024; pc = hexl(PAINT); col = np.zeros((H, W, 3), np.float32) + pc; slo = np.zeros((H, W, 2), np.float32); ao = np.ones((H, W), np.float32); rou = np.full((H, W), .5, np.float32); met = np.zeros((H, W), np.float32)
    for m, key, u, s, du, dv, put in strips('window_paint'):
        if m.kind == 'metal':
            nz = fbm(u / .012, s / .006 + m.seed, 410, 4); C = np.array([.42, .29, .135], np.float32) * (.55 + .75 * smooth(.3, .7, nz))[..., None]; C = under(C, np.array([.055, .042, .030], np.float32), .75 * smooth(.55, .35, nz)); put(col, C); put(rou, np.clip(.50 - .22 * smooth(.35, .7, nz), .2, .7)); put(met, np.full(u.shape, 1.0)); put(slo, grad((.00012 * nz).astype(np.float32), du, dv)); continue
        v, h, r = paint(u, s, m.seed); C = pc * v[..., None]; dirt = np.zeros(u.shape); expo = np.zeros(u.shape)
        if key == 's' and m.kind != 'hinge':
            fid, f, d = faces(m, s); x = u - m.Lu / 2; e = np.exp(-d / .0018); nz = fbm(u / .045 + m.seed * 3, s / .016 + m.seed, 411, 5)
            vert = abs(m.X[2]) > .5; zz = m.o[2] + (x if vert else 0 * x); lowr = 1 - smooth(1.05, 1.45, zz)                              # sun and rain wear the lower part, hands the meeting stiles
            hand = np.exp(-((zz - 1.78) / .13) ** 2) * (m.name in ('stile0b', 'stile1a', 'cover')); pot = e * (.10 + .12 * lowr + .24 * hand) + .03 * lowr * (m.name.startswith('rail') or m.name == 'fix_b')
            expo = smooth(.665, .69, nz * .86 + pot); en = np.minimum(u, m.Lu - u) if not vert else np.full(u.shape, 9.)
            # dirt where a cloth never gets: moulding corners, ends of bars, along the fixed frame
            dirt = np.maximum(dirt, .34 * np.exp(-np.clip(en - .008, 0, 9) / .004) * (m.kind in ('bar', 'leaf'))); dirt = np.maximum(dirt, .30 * np.exp(-np.minimum(s, m.S - s) / .004) * 0)
            if vert and m.kind == 'leaf':
                for zb in [q for a in S.PZ for q in a]: dirt = np.maximum(dirt, .30 * np.exp(-np.abs(zz - zb) / .004) * smooth(.3, .7, fbm(u / .02, s / .01, 412, 2)))
            dirt = np.maximum(dirt, .16 * smooth(.45, .8, fbm(u / .20, s / .02 + m.seed, 413, 3)) * lowr)
        wood = hexl('#87775F') * (1 + .7 * (fbm(u / .05, s / .0009, 414 + m.seed, 3) - .5))[..., None]; ed = np.clip(gauss(expo.astype(np.float32), 3, 3) * (1 - expo) * 2.2, 0, 1); C = under(C, pc * np.array([.96, .94, .88], np.float32) * 1.07, .5 * ed); C = under(C, wood, expo)
        C = under(C, np.array([.20, .17, .12], np.float32), np.clip(dirt, 0, .7)); h = h - .00014 * gauss(expo.astype(np.float32), 1, 1)
        put(col, C); put(slo, grad(h.astype(np.float32), du, dv)); put(rou, np.clip(r + .24 * expo + .2 * dirt, .28, .85)); put(ao, ao_from_h(h.astype(np.float32), du, dv, k=(500, 200, 80)))
    save('window_paint', col, slo, ao, rou, met)

def sill():
    W, H = 1024, 512; pc = hexl(PAINT) * 1.06; col = np.zeros((H, W, 3), np.float32) + pc; slo = np.zeros((H, W, 2), np.float32); ao = np.ones((H, W), np.float32); rou = np.full((H, W), .5, np.float32); low = np.zeros((H, W), np.float32)
    for m, key, u, s, du, dv, put in strips('sill'):
        ps, pp = m.prof['s'], m.prof['p']
        if key != 's':
            v, h, r = paint(u, s, 9); w, hh = m.capsize(); put(col, pc * v[..., None] * .95); put(slo, grad(h.astype(np.float32), du, dv)); continue
        x = u - m.Lu / 2 + m.o[0]; a = np.interp(s, ps, pp[:, 0]); b = np.interp(s, ps, pp[:, 1]); k = np.argmax(m.prof['n'][:, 1] > .999); st = ps[k]; y = s - st                       # y: metres behind the front edge
        v, h, r = paint(u, s, 7, 1.2); C = pc * v[..., None]
        oc, on, orr = oak_sample('mid', u, np.clip((s - .02) / .19, 0, 1), 1.35, 1500); lw = (oc @ LUM)[..., None]; wood = grade(oc, hexl('#9C8769'), .95) * .45 + .55 * lw ** .9 * hexl('#A09381')
        nz = fbm(x / .055, y / .013, 421, 5); nl = fbm(x / .30, 0 * y, 422, 3); grain = np.clip(1.0 - (oc @ LUM), -.4, .4)
        pot = (.30 + .42 * smooth(.38, .66, nl)) * np.exp(-((y + .004) / (.007 + .020 * nl)) ** 2) + .15 * np.exp(-((y - .05) / .04) ** 2) * smooth(.45, .7, fbm(x / .22, y / .06, 423, 3)); expo = smooth(.62, .665, nz * .62 + pot + .10 * grain)
        crk = .6 * smooth(.80, .92, fbm(x / .05, y / .0014, 424, 2)) * smooth(.52, .64, nz * .6 + pot + .12); ed = np.clip(gauss(expo.astype(np.float32), 4, 4) * (1 - expo) * 2.4, 0, 1); C = under(C, pc * np.array([1.02, .99, .93], np.float32) * 1.05, .6 * ed); C = under(C, wood, expo); C = C * (1 - .45 * crk * (1 - expo))[..., None]
        stain = np.zeros(u.shape)
        for (cx, cy, R, a0, al, q) in ((-.98, .070, .044, .5, 4.6, .45), (-.52, .060, .052, 2.5, 5.0, .35), (-.60, .075, .052, 5.2, 2.2, .22)):
            dx, dy = x - cx, y - cy; an = np.mod(np.arctan2(dy, dx) - a0, 2 * np.pi); d = np.hypot(dx, dy) - R; stain = np.maximum(stain, q * np.exp(-np.abs(d / (.0012 + .002 * vnoise(an * 3, 0 * an, 425))) ** 2.2) * smooth(0, .5, an) * (1 - smooth(al - .6, al, an)))
        back = .45 * np.exp(-np.clip(.128 - y, 0, 9) / .012) * (.4 + .9 * fbm(x / .05, y / .02, 426, 3)); C = under(C, np.array([.21, .165, .11], np.float32), np.clip(np.maximum(stain, back), 0, .7)); C *= (1 - .10 * smooth(.45, .75, fbm(x / .18, y / .05, 427, 3)))[..., None]
        hh = h - .00022 * gauss(expo.astype(np.float32), 1.5, 1.5) - .0002 * crk - .0016 * np.exp(-((y + .004) / .012) ** 2) * smooth(.42, .72, fbm(x / .07, 0 * y + 4, 428, 3)); put(low, gauss(hh.astype(np.float32), .004 * du, .002 * dv))
        put(col, C); put(slo, grad(hh.astype(np.float32), du, dv) + on * (expo * .8)[..., None]); put(ao, ao_from_h(hh.astype(np.float32), du, dv, k=(400, 160, 60))); put(rou, np.clip(r * (1 - expo) + .66 * expo + .1 * stain - .06 * np.exp(-((y + .004) / .015) ** 2), .3, .85))
    np.save(TEX + '/_sill_height.npy', low); save('sill', col, slo, ao, rou, 0.0)


if __name__ == '__main__':
    fetch(); todo = [a for a in sys.argv[1:]] or ['sill', 'plaster', 'floor', 'window', 'oak_frame', 'oak_top']
    if 'sill' in todo and 'oak_top' not in todo and os.path.exists(TEX + '/_table_height.npz'):
        sill(); z = dict(np.load(TEX + '/_table_height.npz')); z['sill_low'] = np.load(TEX + '/_sill_height.npy'); np.savez_compressed(TEX + '/_table_height.npz', **z); todo.remove('sill')
    for t in todo: globals()[t]()
