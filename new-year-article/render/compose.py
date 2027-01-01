"""Puts the 3D figures of the teacher's own deck "Happy New Year!" (photographs made by snap.cjs) into twelve pictures, one for each sentence,
and the cover; each picture also as it looks in the evening before the lights are on.
    python compose.py <folder with photographs> <out folder> [id ...]"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LAY, OUT, IDS = sys.argv[1], sys.argv[2], sys.argv[3:]
W, H = 1300, 1480
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
blur = lambda im, r: im.filter(ImageFilter.GaussianBlur(r))
img = lambda a: Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'))


def small(im, w):
    """Smaller, with multiplied alpha: no dark edges."""
    p = np.array(im.convert('RGBA'), float)
    p[..., :3] *= p[..., 3:] / 255
    q = np.array(img(p).resize((w, round(w * im.height / im.width)), Image.LANCZOS), float)
    q[..., :3] = np.clip(q[..., :3] / np.maximum(q[..., 3:], 1) * 255, 0, 255)
    return img(q)


layer = lambda n, w: small(Image.open(os.path.join(LAY, n + '.png')), w)


def ramp(w, h, st):
    y = np.linspace(0, 1, h)
    g = np.stack([np.interp(y, [s[0] for s in st], [rgb(s[1])[k] for s in st]) for k in range(3)], 1)
    return img(g[:, None].repeat(w, 1) + np.random.default_rng(1).uniform(-.5, .5, (h, w, 1))).convert('RGBA')


def glow(im, x, y, r, c, k):
    X, Y = np.meshgrid(np.arange(im.width), np.arange(im.height))
    a = (np.exp(-((X - x) ** 2 + (Y - y) ** 2) / r ** 2 * 2.2) * k)[..., None]
    p = np.array(im, float)
    p[..., :3] += (rgb(c) - p[..., :3]) * a
    return img(p)


def crystal(im, x, y, r, c, k=.5):
    """A large snowflake of thin lines behind the figures."""
    s = 2
    L = Image.new('L', (im.width * s, im.height * s), 0)
    d = ImageDraw.Draw(L)
    X, Y, R = x * s, y * s, r * s
    for i in range(6):
        a = math.pi / 6 + i * math.pi / 3
        P = lambda q, v=0: (X + R * (q * math.cos(a) - v * math.sin(a)), Y + R * (q * math.sin(a) + v * math.cos(a)))
        ln = lambda *p, w=4: d.line([P(*q) for q in p], fill=255, width=w * s, joint='curve')
        ln((.12, 0), (1, 0), w=5)
        for q, b in ((.3, .1), (.48, .17), (.66, .2), (.82, .12)):
            for sd in (-1, 1):
                ln((q, 0), (q + b * .8, sd * b))
                if b > .15:
                    ln((q + b * .42, sd * b * .52), (q + b * .42 + .07, sd * b * .52 + 0), w=3)
        for sd in (-1, 1):
            ln((.3, 0), (.26, sd * .15), w=3)
        ln((1, 0), (1.045, .034), (1.09, 0), (1.045, -.034), (1, 0), w=3)
        b = a + math.pi / 6
        q = lambda t, v=0: (X + R * (t * math.cos(b) - v * math.sin(b)), Y + R * (t * math.sin(b) + v * math.cos(b)))
        d.line([q(.2), q(.56)], fill=255, width=3 * s)
        d.line([q(.56), q(.6, .03), q(.64), q(.6, -.03), q(.56)], fill=255, width=3 * s, joint='curve')
        e = q(.72)
        d.ellipse([e[0] - 5 * s, e[1] - 5 * s, e[0] + 5 * s, e[1] + 5 * s], fill=255)
    L = L.resize(im.size, Image.LANCZOS).point(lambda v: int(v * k))
    im.paste(Image.new('RGBA', im.size, tuple(rgb(c).astype(int)) + (255,)), (0, 0), L)
    return im


def hill(im, y0, amp, ph, c1, c2, n=1.0, soft=1.2):
    """Snow up to a soft wavy line, lighter at its edge."""
    w, h = im.size
    x = np.arange(w) / w
    y = (y0 + amp * np.sin(x * 3.1 * n + ph) + amp * .35 * np.sin(x * 7.3 * n + ph * 2.1)) * h
    Y = np.arange(h)[:, None]
    a = np.clip((Y - y[None]) / soft + .5, 0, 1)[..., None]
    t = np.clip((Y - y[None]) / (h * .34), 0, 1)[..., None] ** .7
    p = np.array(im, float)
    p[..., :3] += (rgb(c1) * (1 - t) + rgb(c2) * t - p[..., :3]) * a
    return img(p)


def soften(q, r):
    p = np.array(q, float)
    p[..., :3] *= p[..., 3:] / 255
    p = np.stack([np.array(blur(img(p[..., i]), r), float) for i in range(4)], -1)
    p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1) * 255, 0, 255)
    return img(p)


def put(im, n, w, cx, bottom, shade=None, soft=0, tone=None, k=0, flip=False, cut=None):
    """A figure with its lowest visible point at bottom; shade = (width, height, strength, colour) of the shadow on the ground."""
    q = layer(n, w)
    if n == 'clean':                                                        # no crumbs of the presents that were taken away
        z = w / 2300; b = np.array(q); x0, x1, y0, y1 = (round(v * z) for v in (1320, 1408, 1635, 1785))
        edge = lambda x: y1 - int(np.argmax(b[y0:y1 + 40, x, 3][::-1] < 20)) + 40     # the back edge of the round stage stays whole
        e0, e1 = edge(x0 - 3), edge(x1 + 3)
        for x in range(x0, x1): b[y0:round(e0 + (e1 - e0) * (x - x0) / (x1 - x0)), x] = 0
        q = img(b)
    if cut:
        q = q.crop([round(v * q.size[i % 2]) for i, v in enumerate(cut)])
    if flip:
        q = q.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.array(q)
    ys, xs = np.nonzero(a[..., 3] > 200)
    x, y = round(cx - (xs.min() + xs.max()) / 2), round(bottom - ys.max())
    if tone:                                                                # far things take the colour of the air
        a = a.astype(float)
        a[..., :3] += (rgb(tone) - a[..., :3]) * k
        q = img(a)
    if soft:
        q = soften(q, soft)
    if shade:
        sw, sh, s, c = shade
        m = Image.new('L', im.size, 0)
        ImageDraw.Draw(m).ellipse([cx - sw / 2, bottom - sh * .62, cx + sw / 2, bottom + sh * .38], fill=int(255 * s))
        im.paste(Image.new('RGBA', im.size, tuple(rgb(c).astype(int)) + (255,)), (0, 0), blur(m, sh * .2))
    f = Image.new('RGBA', im.size, (0, 0, 0, 0))
    f.paste(q, (x, y))
    return Image.alpha_composite(im, f)


def light(im, n, w, cx, cy, k=1.0):
    """Adds light photographed on black: the fireworks."""
    q = np.array(Image.open(os.path.join(LAY, n + '.png')).convert('RGB').resize((w, round(w * 2497 / 2300)), Image.LANCZOS), float)
    ys, xs = np.nonzero(q.max(-1) > 40)
    x, y = round(cx - (xs.min() + xs.max()) / 2), round(cy - (ys.min() + ys.max()) / 2)
    F = np.zeros((im.height, im.width, 3))
    x0, y0, x1, y1 = max(0, x), max(0, y), min(im.width, x + q.shape[1]), min(im.height, y + q.shape[0])
    F[y0:y1, x0:x1] = q[y0 - y:y1 - y, x0 - x:x1 - x]
    soft = np.array(blur(img(F), 16), float) * 1.5 + np.array(blur(img(F), 5), float) * .6
    p = np.array(im, float)
    p[..., :3] = 255 - (255 - p[..., :3]) * (1 - np.clip((F * 1.25 + soft) * k, 0, 255) / 255)
    return img(p)


BULB = ['#d8474a', '#f0b63f', '#3f9a78', '#4f83c4', '#e88a45']


def bulbs(im, lines, on=True, r=15, seed=0):
    """Strings of lamps across the top: lines = (x0, y0, x1, y1, sag, number of lamps)."""
    s, w, h = 3, im.width, im.height
    top = int(max(max(l[1], l[3]) + l[4] for l in lines) + r * 7)
    L = Image.new('RGBA', (w * s, top * s), (0, 0, 0, 0))
    G = Image.new('RGBA', (w, top), (0, 0, 0, 0))
    d, g, n = ImageDraw.Draw(L), ImageDraw.Draw(G), seed
    for x0, y0, x1, y1, sag, m in lines:
        at = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))
        d.line([tuple(v * s for v in at(i / 80)) for i in range(81)], fill=(38, 62, 58, 255), width=round(4.2 * s), joint='curve')
        for i in range(m):
            x, y = at((i + .5) / m)
            c = BULB[n % 5]; n += 1
            e = tuple(rgb(c).astype(int)) if on else tuple((rgb(c) * .5 + 30).astype(int))
            q = lambda a, b, a2, b2: [(x + a) * s, (y + b) * s, (x + a2) * s, (y + b2) * s]
            d.rounded_rectangle(q(-r * .42, -2, r * .42, r * .8), 3 * s, fill=(46, 74, 68, 255))
            d.polygon([((x + dx * r) * s, (y + dy * r) * s) for dx, dy in [(math.sin(t) * (.86 - .22 * math.cos(t) * -1) * .92, 1.75 + math.cos(t) * -1.12) for t in np.linspace(0, 2 * math.pi, 50)]], fill=e + (255,))
            if on:
                d.ellipse(q(-r * .5, r * 1.05, r * .5, r * 2.35), fill=tuple(int(v + (255 - v) * .5) for v in e) + (150,))
                R = r * 3.1
                g.ellipse([x - R, y + r * 1.7 - R, x + R, y + r * 1.7 + R], fill=e + (92,))
            d.ellipse(q(-r * .46, r * .95, -r * .14, r * 1.5), fill=(255, 255, 255, 215 if on else 70))
    full = Image.new('RGBA', im.size, (0, 0, 0, 0))
    if on:
        full.paste(soften(G, r * 1.15), (0, 0))
        im = Image.alpha_composite(im, full)
        full = Image.new('RGBA', im.size, (0, 0, 0, 0))
    full.paste(small(L, w), (0, 0))
    return Image.alpha_composite(im, full)


SAG = [(-30, 30, 500, 24, 62, 7), (500, 24, 960, 30, 50, 6), (960, 30, 1340, 22, 48, 5)]


# ---------- the places ----------
def flakes(im, n=90, seed=3, k=.85, r=(1.6, 5.5)):
    rg, s = np.random.default_rng(seed), 2
    L = Image.new('L', (im.width * s, im.height * s), 0)
    d = ImageDraw.Draw(L)
    for _ in range(n):
        x, y, q = rg.uniform(0, im.width) * s, rg.uniform(0, im.height * .92) * s, rg.uniform(*r) * s
        d.ellipse([x - q, y - q, x + q, y + q], fill=int(255 * k * rg.uniform(.45, 1)))
    im.paste(Image.new('RGBA', im.size, (255, 255, 255, 255)), (0, 0), L.resize(im.size, Image.LANCZOS))
    return im


def snow(w=W, h=H, sky=((0, '#7f9fd6'), (.3, '#b3bfe6'), (.5, '#ecd2dc'), (.62, '#fbe0cc'), (1, '#fbe0cc')), far='#dcdff1', near='#fbfbff', low='#d2dbee', c='#ffffff', k=.5, y=.41, hz=.6, air='#d3d6ec', sun=.5, fall=80):
    im = glow(ramp(w, h, sky), w * .5, h * y, h * .42, '#fff3e2', sun)
    im = crystal(im, w * .5, h * y, h * .385, c, k)
    im = hill(im, hz, .022, .6, far, '#c6cfe9', w / W)
    for cx, s, b in ((.045, 1500, .672), (.965, 1620, .678), (.18, 1050, .64), (.85, 1120, .645)):
        im = put(im, 'firs', s, w * cx, h * b, None, 2.2, air, .4, cut=(0, 0, .5, 1))
    im = hill(im, hz + .06, .016, 2.3, near, low, w / W)
    return flakes(im, fall) if fall else im


NIGHT = dict(sky=((0, '#1b2354'), (.3, '#353c80'), (.5, '#6a5a9c'), (.62, '#b98aa8'), (1, '#b98aa8')), far='#7f83b8', near='#c9cde8', low='#8289b9', c='#dfe4ff', k=.16, air='#5a5f97', sun=.06)


def room(wall, c='#fff6e0', k=.34, y=.4, line=.7, floor=None, cloth=False):
    """A wall with a large snowflake; below it a wooden floor or a white tablecloth with a red border."""
    im = glow(ramp(W, H, wall), W * .5, H * y, H * .46, '#fff1d4', .5)
    im = crystal(im, W * .5, H * y, H * .385, c, k)
    d = ImageDraw.Draw(im, 'RGBA')
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).rectangle([0, H * line - 18, W, H * line], fill=95)
    im.paste(Image.new('RGBA', (W, H), (70, 44, 36, 255)), (0, 0), blur(sh, 10))
    y0 = round(H * line)
    if cloth:
        im.paste(ramp(W, H - y0, ((0, '#fffaf2'), (1, '#ece0d6'))), (0, y0))
        d = ImageDraw.Draw(im, 'RGBA')
        red = (186, 54, 62, 220)
        for yy in (y0 + 24, y0 + 88):
            d.rectangle([0, yy, W, yy + 5], fill=red)
        for i in range(-1, 20):                                             # little snowflakes of the border
            x, yy = 36 + i * 68, y0 + 59
            for a in range(3):
                u, v = math.cos(math.pi / 6 + a * math.pi / 3) * 17, math.sin(math.pi / 6 + a * math.pi / 3) * 17
                d.line([x - u, yy - v, x + u, yy + v], fill=red, width=4)
            d.ellipse([x + 30, yy - 4, x + 38, yy + 4], fill=red)
    else:
        f = np.array(ramp(W, H - y0, floor), float)
        d = None
        for i, t in enumerate(np.linspace(0, 1, 7)[:-1] ** 1.5):            # boards
            yy = int(t * (H - y0))
            f[yy:yy + 4, :, :3] *= .86
            f[yy + 4:yy + 7, :, :3] += 10
        im.paste(img(f), (0, y0))
        d = ImageDraw.Draw(im, 'RGBA')
        d.rectangle([0, y0 - 46, W, y0], fill=(255, 250, 240, 255))
        d.rectangle([0, y0 - 46, W, y0 - 41], fill=(226, 208, 188, 255))
        d.rectangle([0, y0 - 6, W, y0], fill=(214, 192, 170, 255))
    return im


SH = (1060, 150, .42, '#5b64a0')
WOOD = ((0, '#c8925f'), (1, '#dcae7c'))
lit = lambda im: bulbs(im, SAG)
last = {}


def s1():
    return lit(put(snow(), 'globe', 1190, 650, 1385, (900, 130, .42, '#5b64a0')))


def s2():
    return lit(put(snow(sky=((0, '#86b2dd'), (.32, '#bfd5ec'), (.55, '#f5e3e0'), (1, '#f8e6dc'))), 'cal', 1210, 650, 1350, SH))


def s3():
    im = snow(**NIGHT, fall=0)
    q = layer('dial', W)
    im.alpha_composite(q.crop((0, q.height - H, W, q.height)) if q.height > H else q)
    return flakes(im, 120, 5, .9, (2, 7))


def s4():
    return lit(put(room(((0, '#5f9486'), (.5, '#93bda6'), (1, '#c3dac0')), floor=WOOD), 'clean', 1230, 650, 1375, (1060, 140, .4, '#6d4526')))


def s5():
    return lit(put(glow(snow(), 662, 412, 230, '#ffd58a', .85), 'tree', 1210, 650, 1385, SH))


def s6():
    return lit(put(glow(snow(sky=((0, '#6f86c9'), (.3, '#a9a8dc'), (.5, '#e0bfd8'), (.62, '#f8d3c8'), (1, '#f8d3c8'))), 987, 378, 300, '#d3f1ff', .8), 'moroz', 1190, 650, 1385, SH))


def s7():
    im = room(((0, '#9c4650'), (.5, '#c98079'), (1, '#e3b7a4')), k=.3, y=.36, line=.69, cloth=True)
    im = put(im, 'dolls0', 960, 650, 1045, (700, 80, .35, '#8a5a3a'))
    return lit(put(im, 'meal', 820, 645, 1392, (710, 120, .45, '#8a5a3a')))


def s8():
    im = room(((0, '#37546b'), (.5, '#5f8792'), (1, '#9fbcb4')), k=.2, y=.4, line=.83, floor=WOOD)
    w, cx, foot = 1290, 650, 1330
    q = layer('tv', w)
    a = np.array(q)
    ys, xs = np.nonzero(a[..., 3] > 200)
    x, y = round(cx - (xs.min() + xs.max()) / 2), foot - ys.max()
    u = w / 2300 * 2600 / 8.2                                               # pixels for one step of the scene
    mx, my = x + w / 2, y + q.height / 2 + .3 * u
    bw, bh = round(4.72 * u), round(4.34 * u)                               # the screen
    n = snow(1000, round(1000 * bh / bw), **{**NIGHT, 'k': .12, 'hz': .7, 'y': .4, 'air': '#4d5390'}, fall=0)
    n = put(n, 'tower', 850, 500, n.height - 26, (760, 90, .5, '#2b2f66'))
    n = flakes(n, 60, 9, .9, (1.5, 4)).resize((bw, bh), Image.LANCZOS)
    g = np.array(n, float)                                                  # a screen: a little light at the top left, darker corners
    X, Y = np.meshgrid(np.linspace(-1, 1, bw), np.linspace(-1, 1, bh))
    g[..., :3] *= (1 - .34 * np.clip(np.maximum(abs(X), abs(Y)) ** 6, 0, 1))[..., None]
    g[..., :3] += (255 - g[..., :3]) * (np.clip(.13 - (X * .5 + Y * .9 + .75) * .16, 0, .13) * (X + Y < -.5))[..., None]
    sh = Image.new('L', im.size, 0)
    ImageDraw.Draw(sh).ellipse([cx - 480, foot - 50, cx + 480, foot + 34], fill=110)
    im.paste(Image.new('RGBA', im.size, (92, 58, 34, 255)), (0, 0), blur(sh, 20))
    im = glow(im, mx, my, 760, '#aebcf0', .32)
    im.paste(img(g), (round(mx - bw / 2), round(my - bh / 2)))
    f = Image.new('RGBA', im.size, (0, 0, 0, 0))
    f.paste(q, (x, y))
    return lit(Image.alpha_composite(im, f))


def s9():
    return lit(put(glow(snow(sky=((0, '#8f8ccf'), (.3, '#c0acdb'), (.5, '#efc4cb'), (.62, '#fbdac0'), (1, '#fbdac0'))), 650, 600, 200, '#ffd58a', .8), 'kids', 1210, 650, 1375, SH))


def s10():
    im = light(snow(**NIGHT, y=.34, fall=0), 'fw', 1600, 650, 395, 1.0)
    im = glow(im, 650, 420, 620, '#ffcf9a', .16)
    return flakes(put(im, 'city', 1290, 650, 1380, (1120, 140, .5, '#2b2f66')), 50, 8, .8)


def s11():
    im = light(snow(**NIGHT, y=.3, fall=0), 'fw', 1560, 650, 340, 1.0)
    im = glow(im, 650, 700, 620, '#ffcf9a', .2)
    return flakes(put(im, 'tree2', 1230, 650, 1395, (1080, 150, .5, '#2b2f66')), 50, 4, .8)


def s12():
    im = glow(snow(sky=((0, '#79b0de'), (.34, '#bddaee'), (.58, '#fbecd8'), (1, '#f8ecdc')), sun=.6), 729, 407, 240, '#e2f6ff', .8)
    return lit(put(glow(im, 978, 485, 170, '#ffd58a', .8), 'all', 1290, 650, 1385, (1140, 160, .42, '#5b64a0')))


def cover():
    w, h = 2000, 1250
    im = ramp(w, h, ((0, '#8ea6dc'), (.32, '#c0c4e8'), (.52, '#f0d3da'), (.64, '#fce2cd'), (1, '#fce2cd')))
    im = glow(im, 1380, 480, 900, '#fff3e0', .7)
    im = crystal(im, 1420, 500, 560, '#ffffff', .55)
    im = hill(im, .56, .02, 3.4, '#dfe2f3', '#c9d2ea', 1.5)
    im = put(im, 'city', 560, 905, 812, None, 1.6, '#dcd8ec', .5, cut=(0, 0, 1, .86))
    for cx, s, b in ((690, 1100, 790), (1160, 1000, 785), (1950, 1700, 850), (1800, 1150, 790)):
        im = put(im, 'firs', s, cx, b, None, 2.0, '#d3d6ec', .4, cut=(0, 0, .5, 1))
    im = hill(im, .635, .016, 1.1, '#f1f3fb', '#d9e1f2', 1.4)
    im = hill(im, .74, .014, 4.0, '#fdfdff', '#dbe3f3', 1.3)
    im = put(glow(im, 1449, 238, 230, '#ffd58a', .85), 'tree', 1160, 1440, 1180, (1010, 140, .42, '#5b64a0'))
    return bulbs(flakes(im, 70, 12), [(620, -20, 1180, 34, 60, 8), (1180, 34, 1640, 30, 54, 7), (1640, 30, 2040, 20, 46, 6)], r=15, seed=2)


# ---------- before the lights are on ----------
def dark(im, seed=1):
    """The same place in the evening with the lamps off: blue, quiet, one can only guess what is there."""
    w, h = im.size
    a = np.array(blur(im.convert('RGB'), w * .0028), float)
    lum = (a @ np.array([.34, .56, .1]))[..., None] / 255
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h))
    e = np.clip(np.hypot(X, Y) / 1.3, 0, 1)[..., None]
    lo, hi = rgb('#1f2a5c'), rgb('#8f9fd4')
    t = lo + (hi - lo) * (np.clip(lum, 0, 1) ** 1.2 * .84)
    t += (a - lum * 255) * .1
    t *= 1 - .3 * e ** 2
    t += np.random.default_rng(seed).normal(0, 1.6, (h, w, 1))
    return img(t)


def sparkler(n=520):
    """The sparkler that lights the picture."""
    s, rg = 3, np.random.default_rng(5)
    c = n * s * .5
    L = Image.new('L', (n * s, n * s), 0)
    d = ImageDraw.Draw(L)
    for i in range(96):
        a, r = rg.uniform(0, 2 * math.pi), c * rg.uniform(.42, .93)
        r0 = c * rg.uniform(.05, .3)
        p = lambda q, b=0: (c + q * math.cos(a + b), c + q * math.sin(a + b))
        d.line([p(r0), p(r)], fill=int(rg.uniform(120, 255)), width=round(rg.uniform(1.2, 3.2) * s))
        for _ in range(rg.integers(2, 5)):                                  # every spark ends in a small star
            b, q = rg.uniform(0, 2 * math.pi), c * rg.uniform(.03, .085)
            x, y = p(r)
            d.line([x, y, x + q * math.cos(b), y + q * math.sin(b)], fill=235, width=round(1.7 * s))
    f = np.array(L.resize((n, n), Image.LANCZOS), float) / 255
    X, Y = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    R = np.hypot(X, Y)
    core = np.exp(-(R / .13) ** 2)
    halo = np.exp(-(R / .42) ** 2) * .62 * np.clip((1 - R) * 4, 0, 1)
    fs = np.array(blur(img(f * 255), 5), float) / 255
    a = np.clip(core + halo + f * 1.1 + fs * .7, 0, 1) * np.clip((1 - R) * 9, 0, 1)
    k = np.clip(core * 1.3 + f * .75, 0, 1)[..., None]
    col = rgb('#ffbe55') * (1 - k) + rgb('#fffbea') * k
    return img(np.dstack([col, a * 255]))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    meta = os.path.join(OUT, 'pics.json')
    info = {}
    for k in ['s%d' % i for i in range(1, 13)] + ['cover']:
        if IDS and k not in IDS:
            continue
        im = globals()[k]().convert('RGB')
        im.save(os.path.join(OUT, k + '.webp'), quality=int(os.environ.get('Q', 86)), method=6)
        if k == 'cover':
            im.resize((400, 250), Image.LANCZOS).save(os.path.join(OUT, 'cover0.webp'), quality=60, method=6)
        else:
            o = dark(im, int(k[1:]))
            o.resize((im.width * 3 // 4, im.height * 3 // 4), Image.LANCZOS).save(os.path.join(OUT, k + 'o.webp'), quality=64, method=6)
        print(k, im.size, os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024, 'KB', flush=True)
    if not IDS or 'spark' in IDS:
        sparkler().save(os.path.join(OUT, 'spark.webp'), quality=86)
    if not IDS or 'model' in IDS:                                           # the picture of Ex. 1, for the page with the plan
        info['model'] = list(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'model.webp')).size) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'model.webp')) else [3000, 1250]
        json.dump(info, open(meta, 'w'))
