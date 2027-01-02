"""Painted textures (numpy + Pillow).  tex(name) returns the path of a PNG and paints it on the first call."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import map_coordinates, gaussian_filter
from flat_params import C, TEX, FONT, FONT_M, FONT_FALL

os.makedirs(TEX, exist_ok=True)
SS = 2


def rgb(h):
    h = C.get(h, h).lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def font(px, medium=False):
    try: return ImageFont.truetype(FONT_M if medium else FONT, px)
    except Exception: return ImageFont.truetype(FONT_FALL, px)


def noise(w, h, cx, cy, seed=0, oct=3):
    """seamless smooth noise, -1..1, cx × cy cells over the picture"""
    out = np.zeros((h, w)); a = 1; t = 0
    for o in range(oct):
        g = np.random.default_rng(seed * 31 + o).uniform(-1, 1, (max(1, int(cy * 2 ** o)), max(1, int(cx * 2 ** o))))
        y = np.linspace(0, g.shape[0], h, endpoint=False); x = np.linspace(0, g.shape[1], w, endpoint=False)
        out += a * map_coordinates(g, np.meshgrid(y, x, indexing='ij'), order=3, mode='grid-wrap'); t += a; a *= .5
    return out / t * 1.5


def lerp(a, b, t):
    t = np.clip(t, 0, 1)[..., None]; return a * (1 - t) + b * t


def save(arr, name):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(f'{TEX}/{name}.png'); return f'{TEX}/{name}.png'


_P = {}


def painter(f):
    _P[f.__name__] = f; return f


def tex(name, **k):
    p = f'{TEX}/{name}.png'
    if not os.path.exists(p): _P[name](**k) if name in _P else _P[name.rsplit('_', 1)[0]](name.rsplit('_', 1)[1])
    return p


# ------------------------------------------------------------------ wood and floors
@painter
def parquet():
    """herringbone oak, 18 x 18 cells of 7.5 cm = 1.35 m, seamless; alpha-free height map goes to parquet_h"""
    n = 5; per = 2 * n * 2; px = 2048; cell = px / per
    y, x = np.meshgrid(np.arange(px), np.arange(px), indexing='ij'); gx = x / cell; gy = y / cell
    i = np.floor(gx).astype(int); j = np.floor(gy).astype(int); d = (i - j) % (2 * n); hor = d < n
    fx = gx - i; fy = gy - j
    along = np.where(hor, d + fx, (d - n) + (1 - fy)); across = np.where(hor, fy, fx)
    a0 = np.where(hor, (i - d) % per, i % per); b0 = np.where(hor, j % per, (j + (d - n)) % per)
    pid = a0 * 131 + b0 * 7 + np.where(hor, 0, 5000)
    R = np.random.default_rng(5).uniform(0, 1, (12000, 4)); r = R[pid]
    g = np.random.default_rng(8)
    L1 = gaussian_filter(g.uniform(-1, 1, (512, 512)), (1.0, 14), mode='wrap'); L1 /= L1.std()
    L2 = gaussian_filter(g.uniform(-1, 1, (512, 512)), (5, 40), mode='wrap'); L2 /= L2.std()
    u = along * 40 + r[..., 0] * 512; v = across * 48 + r[..., 1] * 512
    wob = 5 * np.sin(along * 1.3 + r[..., 2] * 9)
    fine = map_coordinates(L1, [(v + wob) % 512, u % 512], order=1, mode='grid-wrap')
    big = map_coordinates(L2, [(v * 1.0 + wob) % 512, (u * .6) % 512], order=1, mode='grid-wrap')
    edge = np.minimum(np.minimum(across, 1 - across), np.minimum(along, n - along))
    gap = np.clip((edge - 0.012) / 0.035, 0, 1)
    base = lerp(rgb('#9a6233'), rgb('#d9a566'), .48 + .30 * (r[..., 3] - .5) * 2 * .8 + .10 * fine + .14 * big)
    tint = lerp(rgb('#c9824a'), rgb('#caa05f'), r[..., 2]); base = base * .78 + tint * .22
    base *= (0.45 + 0.55 * gap)[..., None]
    base[gap < .99] *= np.array([1.0, .95, .9])
    h = gap * 200 + 10 * fine + 20
    Image.fromarray(np.clip(h, 0, 255).astype(np.uint8)).save(f'{TEX}/parquet_h.png')
    return save(base, 'parquet')


def _sprig(d, x, y, s, a, col, col2, flower):
    """a quiet little branch: curved stem, paired leaves, one bud"""
    pts = []
    for k in range(13):
        t = k / 12; pts.append((math.sin(t * 2.2) * .16 * s, -t * s))
    ca, sa = math.cos(a), math.sin(a)
    T = lambda p: (x + p[0] * ca - p[1] * sa, y + p[0] * sa + p[1] * ca)
    d.line([T(p) for p in pts], fill=col, width=max(2, int(s * .022)), joint='curve')
    for k in range(2, 12, 2):
        px, py = pts[k]; L = s * .20 * (1 - .05 * k)
        for sg in (-1, 1):
            an = sg * 1.0; poly = []
            for m in range(21):
                t = m / 20; w = math.sin(math.pi * t) ** .8 * L * .24; poly.append((t * L, w))
            for m in range(21):
                t = 1 - m / 20; w = -math.sin(math.pi * t) ** .8 * L * .24; poly.append((t * L, w))
            c, sn = math.cos(-math.pi / 2 + an), math.sin(-math.pi / 2 + an)
            d.polygon([T((px + q[0] * c - q[1] * sn, py + q[0] * sn + q[1] * c)) for q in poly], fill=col)
    bx, by = T((pts[-1][0], pts[-1][1] - s * .04))
    if flower:
        for k in range(5):
            f = k * math.tau / 5 + a; r = s * .065
            d.ellipse([bx + math.cos(f) * r - r * .8, by + math.sin(f) * r - r * .8, bx + math.cos(f) * r + r * .8, by + math.sin(f) * r + r * .8], fill=col2)
        d.ellipse([bx - s * .035, by - s * .035, bx + s * .035, by + s * .035], fill=col)
    else:
        d.ellipse([bx - s * .03, by - s * .05, bx + s * .03, by + s * .03], fill=col2)


@painter
def wallpaper():
    """0.64 m repeat, sprigs in two soft tones on a warm ground with thin vertical laid lines"""
    n = 1024 * SS
    def layer(draw):
        im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
        draw(d); return np.asarray(im.resize((1024, 1024), Image.LANCZOS), float) / 255
    def sprigs(which):
        def f(d):
            for cx, cy, a, fl in ((.25, .36, .25, 1), (.75, .86, -.25, 1), (.25, .86, -.22, 0), (.75, .36, .22, 0)):
                for ox in (-1, 0, 1):
                    for oy in (-1, 0, 1):
                        _sprig(d, (cx + ox) * n, (cy + oy) * n, n * .30, a, 255 if which == 0 else 0, 255 if which == 1 else 0, fl)
        return f
    s = layer(sprigs(0)); f = layer(sprigs(1))
    g = noise(1024, 1024, 5, 5, 3); fine = noise(1024, 1024, 200, 40, 4, 1)
    base = lerp(rgb('#e2c49c'), rgb('#eed5b2'), .5 + .25 * g + .06 * fine)
    x = np.arange(1024); stripe = (np.abs(((x / 1024 * 2) % 1) - .0) < .004) | (np.abs(((x / 1024 * 2) % 1) - .018) < .002)
    base = lerp(base, rgb('#b9ad82') * np.ones_like(base), s * .72 * (.9 + .1 * g))
    base = lerp(base, rgb('#cf8f83') * np.ones_like(base), f * .85)
    base = np.where(stripe[None, :, None], base * .955, base)
    return save(base, 'wallpaper')


# ------------------------------------------------------------------ cloths
def weave(n, k, seed=0):
    """thread pattern -1..1, k threads over the picture"""
    y, x = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); t = math.tau * k / n
    a = np.sin(x * t) * np.where(np.floor(y * k / n * 2) % 2 == 0, 1, -1); return a * .6 + .4 * noise(n, n, k, k, seed, 1)


@painter
def rug():
    """oval rug in its own 0..1 square (u,v), plum ground, honey and rose borders, leaves and flowers"""
    n = 2048; y, x = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); r = np.hypot(x, y); th = np.arctan2(y, x)
    im = np.ones((n, n, 3)) * rgb('#5b3f5c')
    def band(a, b, c):
        im[(r > a) & (r <= b)] = rgb(c)
    band(.93, 1.5, '#b9853f'); band(.90, .93, '#f0dcbc'); band(.74, .90, '#8f3f57'); band(.715, .74, '#f0dcbc'); band(.69, .715, '#b9853f')
    pic = Image.new('L', (n, n), 0); d = ImageDraw.Draw(pic); pic2 = Image.new('L', (n, n), 0); d2 = ImageDraw.Draw(pic2); pic3 = Image.new('L', (n, n), 0); d3 = ImageDraw.Draw(pic3)
    N2 = n / 2
    def leaf(dr, cx, cy, a, L, w):
        p = []
        for m in range(17): t = m / 16; p.append((t * L, math.sin(math.pi * t) ** .8 * w))
        for m in range(17): t = 1 - m / 16; p.append((t * L, -math.sin(math.pi * t) ** .8 * w))
        c, s = math.cos(a), math.sin(a); dr.polygon([((cx + q[0] * c - q[1] * s) * N2 + N2, (cy + q[0] * s + q[1] * c) * N2 + N2) for q in p], fill=255)
    def flower(cx, cy, R, k, a):
        for m in range(k): leaf(d2, cx, cy, a + m * math.tau / k, R, R * .24)
        d3.ellipse([(cx - R * .28) * N2 + N2, (cy - R * .28) * N2 + N2, (cx + R * .28) * N2 + N2, (cy + R * .28) * N2 + N2], fill=255)
    for m in range(40):
        a = m * math.tau / 40; cx, cy = .82 * math.cos(a), .82 * math.sin(a)
        if m % 2 == 0: flower(cx, cy, .046, 8, a)
        else:
            for q in (.5, -.5, math.pi + .5, math.pi - .5): leaf(d, cx, cy, a + math.pi / 2 + q, .050, .013)
    flower(0, 0, .125, 16, 0); flower(0, 0, .07, 8, .2)
    for m in range(12):
        a = m * math.tau / 12
        for k in range(0, 8):
            rr = .17 + k * .047
            for sg in (-1, 1): leaf(d, rr * math.cos(a), rr * math.sin(a), a + sg * .75, .058, .0125)
        flower(.57 * math.cos(a), .57 * math.sin(a), .060, 8, a); b = a + math.pi / 12
        flower(.34 * math.cos(b), .34 * math.sin(b), .036, 6, b); flower(.615 * math.cos(b), .615 * math.sin(b), .034, 6, b)
        for sg in (-1, 1): leaf(d, .47 * math.cos(b), .47 * math.sin(b), b + sg * .5, .075, .016); leaf(d, .47 * math.cos(b), .47 * math.sin(b), b + math.pi + sg * .5, .05, .013)
    def mk(p, c, k):
        m = np.asarray(p.filter(ImageFilter.GaussianBlur(1.2)), float) / 255 * k; return m, rgb(c)
    for p, c, k in ((pic, '#c9a15a', .9), (pic2, '#e6b7a6', .92), (pic3, '#d99a3d', 1)):
        m, cc = mk(p, c, k); im = lerp(im, cc * np.ones_like(im), m)
    knots = noise(n, n, 420, 420, 2, 1); big = noise(n, n, 9, 9, 7)
    im *= (1 + .10 * knots + .07 * big)[..., None]
    return save(im, 'rug')


@painter
def tablecloth():
    """u 0..1 round the edge (repeats 8x), v 0..1 from the table edge down; cream linen with an embroidered border"""
    w, h = 1024, 1024; im = Image.new('RGB', (w * SS, h * SS), tuple(rgb('#f4e7d2').astype(int))); d = ImageDraw.Draw(im); W = w * SS; H = h * SS
    for a, b, c in ((.60, .612, 'rose'), (.935, .947, 'rose'), (.955, .962, 'teal')): d.rectangle([0, a * H, W, b * H], fill=tuple(rgb(c).astype(int)))
    for k in range(4):
        cx = (k + .5) / 4 * W; cy = .775 * H; R = W * .052
        for m in range(5):
            a = m * math.tau / 5 - math.pi / 2; x = cx + math.cos(a) * R * .62; y = cy + math.sin(a) * R * .62
            d.ellipse([x - R * .5, y - R * .5, x + R * .5, y + R * .5], fill=tuple(rgb('rose').astype(int)))
        d.ellipse([cx - R * .33, cy - R * .33, cx + R * .33, cy + R * .33], fill=tuple(rgb('honey').astype(int)))
        x2 = k / 4 * W
        for ox in (0, W):
            for sg in (-1, 1):
                for up in (-1, 1):
                    p = []
                    for m in range(15): t = m / 14; p.append((t, math.sin(math.pi * t) ** .8 * .17))
                    for m in range(15): t = 1 - m / 14; p.append((t, -math.sin(math.pi * t) ** .8 * .17))
                    a = up * .55; c, s = math.cos(a) * sg, math.sin(a); L = W * .075
                    d.polygon([(x2 + ox + (q[0] * c - q[1] * s * sg) * L, cy + (q[0] * s + q[1] * math.cos(a)) * L) for q in p], fill=tuple(rgb('teal' if up > 0 else 'leaf').astype(int)))
            d.ellipse([x2 + ox - R * .18, cy - R * .18, x2 + ox + R * .18, cy + R * .18], fill=tuple(rgb('honey').astype(int)))
    a = np.asarray(im.resize((w, h), Image.LANCZOS), float)
    a *= (1 + .035 * weave(w, 256, 3) + .03 * noise(w, h, 8, 8, 5))[..., None]
    return save(a, 'tablecloth')


@painter
def curtain():
    """dusty rose cloth with small scattered sprigs, 0.5 m repeat"""
    n = 1024 * SS; im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); im2 = Image.new('L', (n, n), 0); d2 = ImageDraw.Draw(im2)
    for cx, cy, a in ((.2, .3, .5), (.7, .2, -.6), (.45, .68, .1), (.92, .74, 1.1), (.12, .88, -1.2)):
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                _sprig(d, (cx + ox) * n, (cy + oy) * n, n * .17, a, 255, 0, 1); _sprig(d2, (cx + ox) * n, (cy + oy) * n, n * .17, a, 0, 255, 1)
    A, B = [np.asarray(i.resize((1024, 1024), Image.LANCZOS), float) / 255 for i in (im, im2)]
    g = noise(1024, 1024, 6, 6, 2); base = lerp(rgb('#a8506a'), rgb('#bd6a7c'), .5 + .22 * g)
    base = lerp(base, rgb('#dba3a0') * np.ones_like(base), A * .8); base = lerp(base, rgb('#f0cfa8') * np.ones_like(base), B * .9)
    base *= (1 + .05 * weave(1024, 256, 1))[..., None]
    return save(base, 'curtain')


@painter
def cushion(kind):
    n = 768; N = n * SS; kinds = dict(star=('honey', '#f3dcae'), check=('cream', 'rose'), flower=('#c8703a', '#f6e2c2'), stripe=('#efe0c8', 'teal'), dot=('#8d3a55', '#e9c3a8'))
    a, b = kinds[kind]; im = Image.new('RGB', (N, N), tuple(rgb(a).astype(int))); d = ImageDraw.Draw(im); c = tuple(rgb(b).astype(int))
    if kind == 'stripe':
        for k in range(0, 14): d.rectangle([(k + .28) / 14 * N, 0, (k + .28 + (.44 if k % 3 else .16)) / 14 * N, N], fill=c)
    elif kind == 'check':
        o = Image.new('RGBA', (N, N), (0, 0, 0, 0)); e = ImageDraw.Draw(o)
        m = np.zeros((N, N)); g = (np.arange(N) * 7 / N % 1 < .5); m = (g[:, None].astype(float) + g[None].astype(float)) / 2
        im = Image.fromarray(lerp(np.ones((N, N, 3)) * rgb(a), np.ones((N, N, 3)) * rgb('#a8506a'), m * .8).astype(np.uint8))
    elif kind == 'dot':
        for i in range(9):
            for j in range(9): x = (i + .5 * (j % 2) + .25) / 9 * N; y = (j + .5) / 9 * N; r = N * .018; d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    elif kind == 'star':
        for i in range(5):
            for j in range(5):
                x = (i + .5 * (j % 2) + .25) / 5 * N; y = (j + .5) / 5 * N; R = N * .045
                d.polygon([(x + math.sin(k * math.pi / 5) * R * (1 if k % 2 == 0 else .48), y - math.cos(k * math.pi / 5) * R * (1 if k % 2 == 0 else .48)) for k in range(10)], fill=c)
    else:
        for i in range(4):
            for j in range(4):
                x = (i + .5 * (j % 2) + .25) / 4 * N; y = (j + .5) / 4 * N; R = N * .05
                for k in range(6): f = k * math.tau / 6; d.ellipse([x + math.cos(f) * R * .8 - R * .5, y + math.sin(f) * R * .8 - R * .5, x + math.cos(f) * R * .8 + R * .5, y + math.sin(f) * R * .8 + R * .5], fill=c)
                d.ellipse([x - R * .4, y - R * .4, x + R * .4, y + R * .4], fill=tuple(rgb('honey').astype(int)))
    A = np.asarray(im.resize((n, n), Image.LANCZOS), float); A *= (1 + .07 * weave(n, 128, 4) + .05 * noise(n, n, 5, 5, 6))[..., None]
    return save(A, 'cushion_' + kind)


# ------------------------------------------------------------------ pictures in frames (own little paintings)
@painter
def picture(kind):
    w, h = 900, 680; rng = np.random.default_rng(len(kind) * 7)
    y, x = np.meshgrid(np.linspace(0, 1, h), np.linspace(0, 1, w), indexing='ij'); br = noise(w, h, 60, 18, 3, 2) * .5 + noise(w, h, 8, 30, 4, 2) * .5
    if kind == 'hills':
        im = lerp(rgb('#e9c9a0') * np.ones((h, w, 3)), rgb('#9db7c4') * np.ones((h, w, 3)), 1 - y * 2 + .08 * br)
        for k, (yy, c) in enumerate(((.42, '#a8a7bd'), (.52, '#8ba08c'), (.64, '#c9a04e'), (.78, '#b5733d'))):
            e = yy + .05 * np.sin(x * (5 + k * 2) + k * 2) + .012 * br; im = lerp(im, rgb(c) * (1 + .10 * br)[..., None], (y - e) * 120)
        p = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(p)
        for k in range(26):
            X = rng.uniform(.03, .97) * w; Y = (.60 + rng.uniform(0, .3)) * h; R = 14 + (Y / h - .5) * 90
            d.line([X, Y, X, Y + R * 1.3], fill=(92, 62, 48), width=4)
            for m in range(40):
                a = rng.uniform(0, math.tau); q = rng.uniform(0, 1) ** .5 * R * .62; rr = R * .17; cc = rgb(rng.choice(['#c8703a', '#d99a3d', '#b5533f', '#8a8a4a'])) * rng.uniform(.8, 1.15)
                d.ellipse([X + math.cos(a) * q - rr, Y - R * .3 + math.sin(a) * q * 1.15 - rr, X + math.cos(a) * q + rr, Y - R * .3 + math.sin(a) * q * 1.15 + rr], fill=tuple(np.clip(cc, 0, 255).astype(int)))
    elif kind == 'sea':
        im = lerp(rgb('#f0d9b6') * np.ones((h, w, 3)), rgb('#6f9fb5') * np.ones((h, w, 3)), 1 - y * 1.8 + .1 * br); e = .55 + .004 * br
        im = lerp(im, lerp(rgb('#3f7f83') * np.ones((h, w, 3)), rgb('#a8cfc4') * np.ones((h, w, 3)), (y - .5) * 1.3 + .25 * noise(w, h, 6, 60, 8, 2)), (y - e) * 200)
        im = lerp(im, rgb('#e5c795') * (1 + .05 * br)[..., None], (y - .86 - .03 * np.sin(x * 6)) * 120)
        p = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(p)
        for X, Y, R in ((.34, .60, 70), (.68, .57, 42)):
            X *= w; Y *= h; d.polygon([(X - R * .7, Y), (X + R * .7, Y), (X + R * .45, Y + R * .28), (X - R * .45, Y + R * .28)], fill=(150, 74, 58))
            d.polygon([(X - R * .05, Y - R * .08), (X - R * .05, Y - R * 1.5), (X + R * .62, Y - R * .08)], fill=(250, 240, 222)); d.polygon([(X - R * .13, Y - R * .08), (X - R * .13, Y - R * 1.25), (X - R * .55, Y - R * .08)], fill=(217, 154, 61))
    else:  # flowers in a jug
        im = lerp(rgb('#d9c3b4') * np.ones((h, w, 3)), rgb('#b9a9c0') * np.ones((h, w, 3)), x * .6 + .5 * noise(w, h, 3, 3, 5) + .15 * br); im = lerp(im, rgb('#a8705a') * (1 + .1 * br)[..., None], (y - .8) * 60)
        p = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(p); cx = w * .5
        d.ellipse([cx - 95, h * .55, cx + 95, h * .90], fill=(63, 110, 118)); d.rectangle([cx - 50, h * .48, cx + 50, h * .62], fill=(63, 110, 118)); d.ellipse([cx - 70, h * .60, cx - 20, h * .8], fill=(110, 156, 158))
        for k in range(60):
            a = rng.uniform(-math.pi, 0); q = rng.uniform(.3, 1) * 190; X = cx + math.cos(a) * q * 1.25; Y = h * .47 + math.sin(a) * q; d.line([cx, h * .52, X, Y], fill=(84, 108, 70), width=4); d.ellipse([X - 26, Y - 9, X + 26, Y + 9], fill=(104, 130, 84))
        for k in range(17):
            a = rng.uniform(-math.pi * .97, -.1); q = rng.uniform(.2, 1) * 180; X = cx + math.cos(a) * q * 1.3; Y = h * .45 + math.sin(a) * q; R = rng.uniform(26, 44); c = rgb(rng.choice(['rose', 'honey', '#f3e2d0', 'rose_l', 'orange']))
            for rr, s in ((1, .86), (.78, 1.0), (.5, .8), (.28, 1.1)): d.ellipse([X - R * rr + rng.uniform(-4, 4), Y - R * rr + rng.uniform(-4, 4), X + R * rr, Y + R * rr], fill=tuple(np.clip(c * s, 0, 255).astype(int)))
    a = np.asarray(p.filter(ImageFilter.GaussianBlur(1.1)), float); a *= (1 + .07 * noise(w, h, 90, 30, 12, 2))[..., None]
    return save(a, 'picture_' + kind)


@painter
def calendar():
    """NOVEMBER 2026, Monday first, the 1st is a Sunday; a hand-drawn heart round the 4"""
    w, h = 1100, 1500; W, H = w * SS, h * SS; paper = tuple(rgb('#fff8ec').astype(int)); ink = tuple(rgb('plum').astype(int)); rose = tuple(rgb('#a8384f').astype(int))
    im = Image.new('RGB', (W, H), paper); d = ImageDraw.Draw(im)
    top = int(.345 * H)
    pic = Image.open(tex('picture_hills')).resize((W, int(W * 680 / 900)), Image.LANCZOS); im.paste(pic.crop((0, 0, W, top)), (0, 0))
    d.rectangle([0, top, W, top + .006 * H], fill=tuple(rgb('honey').astype(int)))
    f = font(int(.083 * H)); t = 'NOVEMBER'; bb = d.textbbox((0, 0), t, font=f); d.text(((W - bb[2] + bb[0]) / 2 - bb[0], top + .018 * H), t, font=f, fill=rose)
    y0 = top + .128 * H; cw = W * .90 / 7; x0 = W * .05; f2 = font(int(.027 * H), True); f3 = font(int(.052 * H)); rh = (H * .985 - y0 - .045 * H) / 6
    for k, s in enumerate(('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')):
        bb = d.textbbox((0, 0), s, font=f2); d.text((x0 + (k + .5) * cw - (bb[2] + bb[0]) / 2, y0), s, font=f2, fill=rose if k > 4 else ink)
    d.line([x0, y0 + .040 * H, W - x0, y0 + .040 * H], fill=tuple(rgb('#cdb9a0').astype(int)), width=3 * SS)
    gy = y0 + .046 * H; pos = None
    for day in range(1, 31):
        k = day + 5; c, r = k % 7, k // 7; s = str(day); bb = d.textbbox((0, 0), s, font=f3); cx = x0 + (c + .5) * cw; cy = gy + (r + .5) * rh
        if day == 4: pos = (cx, cy)
        d.text((cx - (bb[2] + bb[0]) / 2, cy - (bb[3] + bb[1]) / 2), s, font=f3, fill=rose if c > 4 else ink)
    rng = np.random.default_rng(2); red = (196, 38, 52)
    for loop in range(2):                                                # felt pen, drawn twice round
        R = rh * (.74 + .04 * loop); pts = []
        for k in range(121):
            t = k / 120 * math.tau + .15 * loop; X = 16 * math.sin(t) ** 3; Y = -(13 * math.cos(t) - 3.6 * math.cos(2 * t) - 1.6 * math.cos(3 * t) - .8 * math.cos(4 * t))
            j = 1 + .02 * math.sin(t * 3 + loop * 2); pts.append((pos[0] + X / 16 * R * 1.05 * j + loop * 5, pos[1] + (Y - 2.6) / 16 * R * .98 * j - loop * 3))
        for k in range(120):
            ww = (7.5 + 2.2 * math.sin(k * .11 + loop)) * SS; d.line([pts[k], pts[k + 1]], fill=red, width=int(ww)); x, y = pts[k]; d.ellipse([x - ww / 2, y - ww / 2, x + ww / 2, y + ww / 2], fill=red)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), float); a *= (1 + .018 * noise(w, h, 90, 120, 3, 2) + .012 * noise(w, h, 4, 5, 9))[..., None]
    return save(a, 'calendar')


@painter
def tiles():
    """kitchen tiles, 4 x 4 of 12 cm; cream glaze, every fourth with a small teal flower"""
    n = 1536; N = n; k = 4; c = N // k; im = np.zeros((N, N, 3)); rng = np.random.default_rng(3); hm = np.zeros((N, N))
    im[:] = rgb('#cdbda6')
    yy, xx = np.meshgrid(np.linspace(-1, 1, c), np.linspace(-1, 1, c), indexing='ij')
    dist = 1 - np.maximum(np.abs(xx), np.abs(yy)); m = np.clip((dist - .025) * 60, 0, 1); dome = np.clip((dist - .025) / .14, 0, 1) ** .5
    for i in range(k):
        for j in range(k):
            base = rgb('#f3e6d0') * (1 + rng.uniform(-.045, .03)) * np.array([1, 1 + rng.uniform(-.01, .01), 1 + rng.uniform(-.03, .02)]); t = np.ones((c, c, 3)) * base
            if (i + 2 * j) % 4 == 0:
                p = Image.new('L', (c, c), 0); d = ImageDraw.Draw(p)
                for q in range(8):
                    a = q * math.pi / 4; L = c * (.30 if q % 2 == 0 else .22); pol = []
                    for s in range(15): z = s / 14; pol.append((z * L, math.sin(math.pi * z) * L * .2))
                    for s in range(15): z = 1 - s / 14; pol.append((z * L, -math.sin(math.pi * z) * L * .2))
                    d.polygon([(c / 2 + u * math.cos(a) - v * math.sin(a), c / 2 + u * math.sin(a) + v * math.cos(a)) for u, v in pol], fill=255)
                mm = np.asarray(p.filter(ImageFilter.GaussianBlur(1.5)), float) / 255; t = lerp(t, rgb('#4f8d90') * np.ones_like(t), mm * .88)
                p = Image.new('L', (c, c), 0); d = ImageDraw.Draw(p); r = c * .055; d.ellipse([c / 2 - r, c / 2 - r, c / 2 + r, c / 2 + r], fill=255)
                for q in range(4):
                    X, Y = [(0, 0), (c, 0), (0, c), (c, c)][q]; r2 = c * .17; d.pieslice([X - r2, Y - r2, X + r2, Y + r2], 0, 360, fill=255)
                t = lerp(t, rgb('honey') * np.ones_like(t), np.asarray(p, float) / 255 * .8)
            sl = (slice(i * c, (i + 1) * c), slice(j * c, (j + 1) * c)); im[sl] = lerp(im[sl], t, m); hm[sl] = dome * 220
    im *= (1 + .03 * noise(N, N, 12, 12, 3))[..., None]
    Image.fromarray(hm.astype(np.uint8)).save(f'{TEX}/tiles_h.png')
    return save(im, 'tiles')


# ------------------------------------------------------------------ out of the window
@painter
def sky(kind):
    """wide painted evening sky, u round the town, v from below the horizon (0) to high up (1)"""
    w, h = 4096, 2048; y, x = np.meshgrid(np.linspace(1, 0, h), np.linspace(0, 1, w), indexing='ij')
    if kind == 'dusk': st = [(0, '#d9a58f'), (.14, '#eab596'), (.20, '#eeb9a0'), (.27, '#dcaab4'), (.37, '#b79cc4'), (.52, '#8d8ac2'), (.74, '#6a72b0'), (1, '#525c9c')]
    else: st = [(0, '#3b3c70'), (.14, '#454680'), (.20, '#43457f'), (.30, '#343a72'), (.48, '#262d60'), (.75, '#1a2150'), (1, '#131a42')]
    ps = [a for a, _ in st]; cs = np.array([rgb(c) for _, c in st]); im = np.stack([np.interp(y, ps, cs[:, k]) for k in range(3)], -1)
    # long soft clouds: lit from below, shadowed on top
    yy = y * 1.0; n1 = noise(w, h, 10, 26, 41, 5); n2 = noise(w, h, 22, 60, 42, 4); band = np.exp(-((y - .36) / .13) ** 2) * .9 + np.exp(-((y - .60) / .15) ** 2) * .55
    d = np.clip((n1 * .75 + n2 * .35 - .10) * 2.4, 0, 1) * band; d2 = np.roll(d, -int(h * .012), 0); edge = np.clip(d2 - d, -1, 1)
    if kind == 'dusk':
        im = lerp(im, rgb('#a98fb9') * np.ones_like(im), d * .62); im = lerp(im, rgb('#f6bfa6') * np.ones_like(im), np.clip(-edge * 3.0, 0, 1) * .75 * np.clip(1.35 - y * 1.3, 0, 1)); im = lerp(im, rgb('#7c76ae') * np.ones_like(im), np.clip(edge * 2.4, 0, 1) * .5)
    else:
        im = lerp(im, rgb('#3c4076') * np.ones_like(im), d * .5); im = lerp(im, rgb('#5a5890') * np.ones_like(im), np.clip(-edge * 2.5, 0, 1) * .5)
        r = np.random.default_rng(4); st_ = np.zeros((h, w))
        for _ in range(520):
            X = r.integers(4, w - 4); Y = r.integers(4, int(h * .68)); a = r.uniform(.25, 1) ** 2; st_[Y - 2:Y + 3, X - 2:X + 3] += a * np.exp(-(np.add.outer(np.arange(-2, 3) ** 2, np.arange(-2, 3) ** 2)) / 1.6)
        im = lerp(im, rgb('#f4ecd8') * np.ones_like(im), st_ * (1 - d) * .9)
    im += np.random.default_rng(1).normal(0, 1.1, im.shape); return save(im, 'sky_' + kind)


@painter
def panes():
    """8 lit windows in a 4 x 2 atlas: curtains, a lamp, flower pots, a plant; seen from the street"""
    n = 256; S_ = 2; out = np.zeros((2 * n, 4 * n, 3)); r = np.random.default_rng(12)
    for k in range(8):
        N = n * S_; im = Image.new('RGB', (N, N)); yy, xx = np.meshgrid(np.linspace(0, 1, N), np.linspace(0, 1, N), indexing='ij'); warm = [('#ffd991', '#e69a48'), ('#ffe2a6', '#dd8f42'), ('#ffcb7c', '#c97a3a')][k % 3]
        cx, cy = r.uniform(.35, .65), r.uniform(.25, .5); g = np.exp(-(((xx - cx) / .42) ** 2 + ((yy - cy) / .5) ** 2)); im = Image.fromarray(lerp(rgb(warm[1]) * np.ones((N, N, 3)), rgb(warm[0]) * np.ones((N, N, 3)), g).astype(np.uint8)); d = ImageDraw.Draw(im)
        cc = tuple((rgb(['#c86f55', '#d8a05a', '#8d6a86', '#e9c896', '#a85a62', '#7f8f7a', '#e3b27a', '#b8705a'][k])).astype(int))
        if k % 4 != 3:
            for sg in (0, 1):
                e = [(0 if sg == 0 else N, 0)] + [((.10 + .24 * (1 - t) ** 1.4 * (1 if k % 2 else .7)) * N if sg == 0 else N - (.10 + .24 * (1 - t) ** 1.4 * (1 if k % 2 else .7)) * N, t * N) for t in np.linspace(0, 1, 16)] + [(0 if sg == 0 else N, N)]; d.polygon(e, fill=cc)
                for q in range(3): X = (.03 + .05 * q) * N; X = X if sg == 0 else N - X; d.line([X, 0, X * (1 if sg else .8), N], fill=tuple(int(c * .82) for c in cc), width=6)
        if k in (1, 4): d.line([cx * N, 0, cx * N, .2 * N], fill=(120, 76, 50), width=5); d.polygon([(cx * N - 42, .32 * N), (cx * N + 42, .32 * N), (cx * N + 20, .19 * N), (cx * N - 20, .19 * N)], fill=(255, 240, 190))
        if k in (0, 2, 5, 6):
            for q in range(2):
                X = (.34 + .30 * q) * N; d.rectangle([X - 22, .86 * N, X + 22, N], fill=(142, 78, 50))
                for m in range(14): a = r.uniform(-math.pi, 0); R_ = r.uniform(18, 62); d.ellipse([X + math.cos(a) * R_ - 14, .85 * N + math.sin(a) * R_ - 14, X + math.cos(a) * R_ + 14, .85 * N + math.sin(a) * R_ + 14], fill=(96, 104, 62))
        out[(k // 4) * n:(k // 4 + 1) * n, (k % 4) * n:(k % 4 + 1) * n] = np.asarray(im.resize((n, n), Image.LANCZOS), float)
    return save(out, 'panes')


@painter
def street():
    """ground from above, 70 x 70 m: a street that runs away and bends, pavements, lawns under drifted leaves. Row 0 is far away."""
    n = 2048; m = 70 / n; y, x = np.meshgrid(np.linspace(70, 0, n), np.linspace(-35, 35, n), indexing='ij'); b = noise(n, n, 9, 9, 3, 4); f = noise(n, n, 150, 150, 4, 2); c = 2.0 + 5 * np.sin((y - 14) / 30)
    cross = np.abs(y - 34) ; road = np.minimum(np.abs(x - c), np.where(np.abs(y - 31) < 3.3, 0, 99)); cob = noise(n, n, 230, 230, 6, 1)
    grass = lerp(rgb('#5f6a45'), rgb('#7d7f4c'), .5 + .5 * b); lv = np.clip((noise(n, n, 60, 60, 9, 3) + b * .7) * 2.2 + .35, 0, 1); grass = lerp(grass, lerp(rgb('#b5733a'), rgb('#d9a24a'), .5 + .6 * f), lv * .85)
    pav = lerp(rgb('#a79a98'), rgb('#bdb0a8'), .5 + .4 * cob + .2 * b); asp = lerp(rgb('#5d5a6c'), rgb('#716c7c'), .5 + .3 * f + .35 * b)
    im = lerp(grass, pav, np.clip((4.9 + .05 * b - road) * 12, 0, 1)); im = lerp(im, rgb('#d2c6b8') * np.ones_like(im), np.clip(1 - np.abs(road - 3.45) * 9, 0, 1)); im = lerp(im, asp, np.clip((3.35 - road) * 14, 0, 1))
    im = lerp(im, lerp(rgb('#b9713a'), rgb('#dba54e'), .5 + .6 * f), np.clip((noise(n, n, 110, 110, 19, 3) - .25 + .25 * np.exp(-((road - 3.1) / .5) ** 2) + .1 * b) * 4, 0, 1) * .75)
    wet = np.clip((3.3 - road) * 8, 0, 1) * (.55 + .45 * np.clip(b * 1.5 + .5, 0, 1)); Image.fromarray(np.clip(wet * 255, 0, 255).astype(np.uint8)).save(f'{TEX}/street_h.png'); return save(im, 'street')


if __name__ == '__main__':
    import sys, time
    for n in sys.argv[1:]:
        p = f'{TEX}/{n}.png'; os.path.exists(p) and os.remove(p); t = time.time(); print(tex(n), round(time.time() - t, 1))
