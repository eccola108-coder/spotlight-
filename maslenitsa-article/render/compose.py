"""Puts the 3D figures of the teacher's own deck "Happy Maslenitsa!" (layers made by snap.cjs) into thirteen pictures, one for each sentence,
and the cover; each picture also as it looks through a frozen window.
    python compose.py <folder with layers> <out folder> [id ...]"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LAY, OUT, IDS = sys.argv[1], sys.argv[2], sys.argv[3:]
W, H = 1300, 1480
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
blur = lambda im, r: im.filter(ImageFilter.GaussianBlur(r))


def layer(n, w):
    """A figure, w pixels wide (the whole shot, not only the figure)."""
    im = Image.open(os.path.join(LAY, n + '.png')).convert('RGBA')
    if n == 'sun':                                                          # only the sun itself, no roof and no tree
        from scipy import ndimage
        a = np.array(im)
        lb, _ = ndimage.label(a[..., 3] > 60)
        keep = ndimage.binary_dilation(lb == lb[im.height // 2, im.width // 2], iterations=2)
        a[..., 3] = a[..., 3] * keep
        im = Image.fromarray(a)
    p = np.array(im, float)                                                 # shrink with multiplied alpha: no dark edges
    p[..., :3] *= p[..., 3:] / 255
    q = Image.fromarray(p.round().astype('uint8')).resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    q = np.array(q, float)
    q[..., :3] = np.clip(q[..., :3] / np.maximum(q[..., 3:], 1) * 255, 0, 255)
    return Image.fromarray(q.astype('uint8'))


def ramp(w, h, st):
    y = np.linspace(0, 1, h)
    g = np.stack([np.interp(y, [s[0] for s in st], [rgb(s[1])[k] for s in st]) for k in range(3)], 1)
    return Image.fromarray(np.clip(g[:, None].repeat(w, 1) + np.random.default_rng(1).uniform(-.5, .5, (h, w, 1)), 0, 255).round().astype('uint8')).convert('RGBA')


def glow(im, x, y, r, c, k):
    w, h = im.size
    X, Y = np.meshgrid(np.arange(w), np.arange(h))
    d = np.hypot(X - x, Y - y) / r
    a = (np.exp(-d * d * 2.2) * k)[..., None]
    p = np.array(im, float)
    p[..., :3] += (rgb(c) - p[..., :3]) * a
    return Image.fromarray(p.round().astype('uint8'))


def lace(im, x, y, r, c, k=.5):
    """The sun of carved wood behind the figures: rings, petals, dots."""
    s = 2
    L = Image.new('L', (im.width * s, im.height * s), 0)
    d = ImageDraw.Draw(L)
    X, Y, R = x * s, y * s, r * s
    for q, w_ in ((.55, 2), (.6, 4), (.66, 2), (.7, 5), (.74, 2)):
        d.ellipse([X - R * q, Y - R * q, X + R * q, Y + R * q], outline=255, width=w_ * s)
    for i in range(32):
        a = i * math.pi / 16
        for (r0, r1, r2, w_), off in (((.75, .84, 1.0, .055), 0), ((.79, .86, .95, .028), math.pi / 32)):
            p = lambda q, v: (X + R * (q * math.cos(a + off) - v * math.sin(a + off)), Y + R * (q * math.sin(a + off) + v * math.cos(a + off)))
            d.line([p(r0, 0), p(r1, w_), p(r2, 0), p(r1, -w_), p(r0, 0)], fill=255, width=2 * s, joint='curve')
        q = (X + R * 1.045 * math.cos(a), Y + R * 1.045 * math.sin(a))
        d.ellipse([q[0] - 5 * s, q[1] - 5 * s, q[0] + 5 * s, q[1] + 5 * s], fill=255)
    L = L.resize(im.size, Image.LANCZOS).point(lambda v: int(v * k))
    im.paste(Image.new('RGBA', im.size, tuple(rgb(c).astype(int)) + (255,)), (0, 0), L)
    return im


def hill(im, y0, amp, ph, c1, c2, n=1.0, soft=1.2):
    """Snow or grass up to a soft wavy line, lighter at its edge."""
    w, h = im.size
    x = np.arange(w) / w
    y = (y0 + amp * np.sin(x * 3.1 * n + ph) + amp * .35 * np.sin(x * 7.3 * n + ph * 2.1)) * h
    Y = np.arange(h)[:, None]
    a = np.clip((Y - y[None]) / soft + .5, 0, 1)[..., None]
    t = np.clip((Y - y[None]) / (h * .34), 0, 1)[..., None] ** .7
    p = np.array(im, float)
    p[..., :3] += (rgb(c1) * (1 - t) + rgb(c2) * t - p[..., :3]) * a
    return Image.fromarray(p.round().astype('uint8'))


def put(im, n, w, cx, bottom, shade=None, soft=0, tone=None, k=0, flip=False):
    """A layer with its lowest visible point at bottom; shade = (width, height, strength, colour) of the shadow on the ground."""
    q = layer(n, w)
    if flip:
        q = q.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.array(q)
    ys, xs = np.nonzero(a[..., 3] > 90)
    x, y = round(cx - (xs.min() + xs.max()) / 2), round(bottom - ys.max())
    if tone:                                                                # far things take the colour of the air
        a = a.astype(float)
        a[..., :3] += (rgb(tone) - a[..., :3]) * k
        q = Image.fromarray(a.round().astype('uint8'))
    if soft:
        p = np.array(q, float)
        p[..., :3] *= p[..., 3:] / 255
        p = np.stack([np.array(blur(Image.fromarray(p[..., i].round().astype('uint8')), soft), float) for i in range(4)], -1)
        p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1) * 255, 0, 255)
        q = Image.fromarray(p.astype('uint8'))
    if shade:
        sw, sh, s, c = shade
        m = Image.new('L', im.size, 0)
        ImageDraw.Draw(m).ellipse([cx - sw / 2, bottom - sh * .62, cx + sw / 2, bottom + sh * .38], fill=int(255 * s))
        im.paste(Image.new('RGBA', im.size, tuple(rgb(c).astype(int)) + (255,)), (0, 0), blur(m, sh * .2))
    f = Image.new('RGBA', im.size, (0, 0, 0, 0))
    f.paste(q, (x, y))
    return Image.alpha_composite(im, f)


# ---------- the places ----------
def snow(w=W, h=H, sky=((0, '#8fb6dd'), (.34, '#c3d9ec'), (.6, '#f3e9ea'), (1, '#f6ece8')), far='#dfe7f4', near='#fbfcff', low='#d3def0', c='#ffffff', k=.42, x=.5, y=.42, hz=.6, firs=True, air='#d5e1f0'):
    im = glow(ramp(w, h, sky), w * .5, h * y, h * .42, '#fff6e6', .5)
    im = lace(im, w * x, h * y, h * .385, c, k)
    im = hill(im, hz, .022, .6, far, '#c9d6ec', w / W)
    if firs:
        for cx, s, b in ((.045, 800, .665), (.965, 860, .672), (.17, 560, .635), (.86, 600, .64)):
            im = put(im, 'firs', s, w * cx, h * b, None, 2.2, air, .42)
    return hill(im, hz + .06, .016, 2.3, near, low, w / W)


def meadow(w=W, h=H, k=.5):
    im = glow(ramp(w, h, ((0, '#8cc0e4'), (.36, '#c8e2ee'), (.62, '#fbf0d6'), (1, '#f7ecd0'))), w * .5, h * .42, h * .42, '#fff6d8', .55)
    im = lace(im, w * .5, h * .42, h * .385, '#ffffff', k)
    im = hill(im, .6, .02, .6, '#b9d6a0', '#94bd7a', w / W)
    return hill(im, .665, .016, 2.3, '#cfe3a8', '#8fb96a', w / W)


def home(wall=((0, '#7fa9a6'), (.5, '#a9c9c0'), (1, '#c9dccf')), c='#fdf7e6', k=.5, y=.4, cloth=.7):
    """A wall with a carved sun and a white tablecloth with a red border."""
    im = glow(ramp(W, H, wall), W * .5, H * y, H * .45, '#fff3d6', .5)
    im = lace(im, W * .5, H * y, H * .385, c, k)
    t = ramp(W, H, ((0, '#fffaf0'), (cloth, '#fffaf0'), (1, '#eadfd2')))
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).rectangle([0, H * cloth, W, H], fill=255)
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).rectangle([0, H * cloth - 16, W, H * cloth], fill=90)
    im.paste(Image.new('RGBA', (W, H), (70, 90, 86, 255)), (0, 0), blur(sh, 9))
    im.paste(t, (0, 0), m)
    d = ImageDraw.Draw(im, 'RGBA')
    for yy, th in ((H * cloth + 26, 5), (H * cloth + 82, 5)):
        d.rectangle([0, yy, W, yy + th], fill=(190, 62, 66, 215))
    for i in range(-1, 27):
        x, yy, r = 25 + i * 50, H * cloth + 56, 15
        d.polygon([(x, yy - r), (x + r, yy), (x, yy + r), (x - r, yy)], outline=(190, 62, 66, 215), width=4)
        d.ellipse([x + 22, yy - 4, x + 30, yy + 4], fill=(190, 62, 66, 215))
    return im


SH = (1060, 150, .42, '#5b6f9c')


def s1():
    return put(home(), 'tea', 1130, 650, 1385, (1000, 120, .4, '#8a5a3a'))


def s2():
    return put(snow(), 'winter', 1180, 650, 1375, SH)


def s3():
    return put(meadow(), 'spring', 1180, 650, 1375, (1060, 150, .42, '#4f6f3a'))


def s2_at_s3():
    return s2().convert('RGB')


def s4():
    return put(snow(x=.5, y=.44, sky=((0, '#86aede'), (.34, '#bcd3ee'), (.6, '#f6e6e6'), (1, '#f6ece8'))), 'doll', 1180, 650, 1330, SH)


def s5():
    im = snow(y=.4, sky=((0, '#9fb2de'), (.34, '#cbd3ec'), (.6, '#fbe9da'), (1, '#f6ece8')))
    return put(im, 'doll2', 1360, 650, 1425, (1240, 160, .42, '#5b6f9c'))


def s6():
    im = home(((0, '#a8606a'), (.5, '#cf9a92'), (1, '#e5c5b4')), k=.42, y=.36)
    im = put(im, 'family', 1190, 790, 1180, (760, 90, .35, '#8a5a3a'))
    return put(im, 'tea2', 760, 400, 1420, (660, 100, .45, '#8a5a3a'))


def s7():
    return put(home(y=.34, cloth=.58), 'pan', 1220, 650, 1420, (1020, 260, .4, '#8a5a3a'))


def s8():
    im = ramp(W, H, ((0, '#6fb0de'), (.45, '#b9dcee'), (.72, '#fbeecd'), (1, '#f7e2b4')))
    im = glow(im, 650, 400, 760, '#fff2b8', .8)
    im = lace(im, 650, 400, 560, '#ffffff', .6)
    im = hill(im, .62, .018, .6, '#e6edf7', '#cbd8ec')
    im = hill(im, .68, .014, 2.3, '#fdfdff', '#d9e2f1')
    im = put(im, 'sun', 860, 650, 790)
    return put(im, 'sunpan', 1060, 650, 1455, (880, 330, .4, '#5b6f9c'))


def s9():
    return put(snow(sky=((0, '#7fb3da'), (.34, '#bfdcea'), (.6, '#fbeedd'), (1, '#f6ece8')), y=.46), 'tug', 1180, 650, 1340, SH)


def s10():
    return put(snow(sky=((0, '#8f8ccc'), (.3, '#c4acd6'), (.5, '#f2c3c6'), (.62, '#fbdcc0'), (1, '#fbdcc0')), far='#d9cfe9', near='#fdf3f4', low='#d9cfe6', k=.4, y=.42, air='#dfc6dc'), 'peace', 1180, 650, 1375, (1060, 150, .4, '#6d5a92'))


def s11():
    im = snow(sky=((0, '#232a5e'), (.3, '#4b4488'), (.5, '#a9638f'), (.62, '#f0a27c'), (1, '#f0a27c')), far='#8d86bd', near='#d3cbe6', low='#8a86bb', c='#ffe2b0', k=.3, air='#70639f')
    im = glow(im, 650, 950, 620, '#ffb35c', .62)
    im = put(im, 'fire', 1180, 650, 1375, (1060, 150, .5, '#2f2b62'))
    f = glow(im, 650, 1010, 460, '#ffc068', .2)
    a = np.array(f, float)                                                  # evening: the edges of the picture are darker, the fire shines
    X, Y = np.meshgrid(np.arange(W), np.arange(H))
    d = np.clip(np.hypot((X - 650) / 860, (Y - 960) / 980) - .45, 0, 1)[..., None]
    a[..., :3] *= 1 - d * np.array([.62, .58, .36])
    rg = np.random.default_rng(7)
    f = Image.fromarray(a.round().astype('uint8'))
    sp = Image.new('RGBA', (W, H), (255, 190, 90, 0))
    dr = ImageDraw.Draw(sp)
    for _ in range(80):
        t = rg.uniform(0, 1)
        x, y, r = 650 + rg.normal(0, 110 + 250 * t), 900 - 800 * t, rg.uniform(1.6, 5) * (1 - .5 * t)
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(255, int(rg.uniform(170, 225)), 100, int(230 * (1 - .6 * t))))
    return Image.alpha_composite(f, sp)


def s12():
    im = snow(sky=((0, '#7aa9dc'), (.34, '#bdd4ee'), (.6, '#fbe7d4'), (1, '#f6ece8')), y=.4)
    im = put(im, 'tug2', 1160, 650, 1130, (1040, 140, .4, '#5b6f9c'))
    return put(im, 'pan', 820, 650, 1470, (760, 200, .42, '#5b6f9c'))


def s13():
    im = put(meadow(), 'spring', 1210, 650, 1240, (1080, 150, .42, '#4f6f3a'))
    im = put(im, 'family', 620, 1000, 1345, (420, 70, .5, '#43603a'))
    return put(im, 'kids', 980, 430, 1400, (700, 80, .45, '#43603a'))


def cover():
    w, h = 2000, 1250
    im = ramp(w, h, ((0, '#93bce2'), (.34, '#c6dcee'), (.6, '#fbeadb'), (1, '#f8e6d8')))
    im = glow(im, 1380, 500, 900, '#fff4dc', .7)
    im = lace(im, 1400, 520, 560, '#ffffff', .5)
    im = hill(im, .57, .02, 3.4, '#e1e9f5', '#cbd8ec', 1.5)
    for cx, s, b in ((1010, 560, 800), (880, 400, 775), (1940, 760, 820), (1800, 520, 775)):
        im = put(im, 'firs', s, cx, b, None, 2.2, '#d5e1f0', .4)
    im = hill(im, .63, .016, 1.1, '#f4f7fd', '#d9e3f3', 1.4)
    im = hill(im, .735, .014, 4.0, '#fdfdff', '#dbe4f3', 1.3)
    im = put(im, 'doll', 1090, 1440, 1085, (960, 130, .4, '#5b6f9c'))
    return put(im, 'pan', 480, 1440, 1235, (430, 110, .45, '#5b6f9c'))


# ---------- the frozen window ----------
def ferns(w, h, seed, k=1.0):
    """Ice flowers: bent stems with branches, thick from the edges, thinner in the middle."""
    s = 2
    L = Image.new('L', (w * s, h * s), 0)
    d = ImageDraw.Draw(L)
    rg = np.random.default_rng(seed)

    def stem(x, y, a, ln, th, depth):
        n = max(5, int(ln / 15))
        bend = rg.uniform(-.55, .55) / n
        for i in range(n):
            t = i / n
            x2, y2 = x + math.cos(a) * ln / n, y + math.sin(a) * ln / n
            d.line([x, y, x2, y2], fill=int(255 * (1 - .45 * t) * (1 if depth == 2 else .8)), width=max(1, round(th * (1 - .75 * t))))
            x, y, a = x2, y2, a + bend
            if depth and i:
                for sd in (-1, 1):
                    stem(x, y, a + sd * rg.uniform(.85, 1.08), ln * (.36 if depth == 2 else .3) * (1 - t) ** .7 * rg.uniform(.75, 1.1), th * .55, depth - 1)
    P = [(rg.uniform(0, 1), 0 if i % 2 else 1) for i in range(9)] + [(0 if i % 2 else 1, rg.uniform(0, 1)) for i in range(10)]
    for x, y in P:
        a = math.atan2(.5 - y + rg.normal(0, .28), .5 - x + rg.normal(0, .28))
        stem(x * w * s, y * h * s, a, rg.uniform(.2, .46) * w * s * k, 6 * s, 2)
    return np.asarray(L.resize((w, h), Image.LANCZOS), float) / 255


def frost(im, seed=1, clear=0.0):
    w, h = im.size
    im = im.convert('RGB')
    a = np.array(blur(im, w * .0085), float)
    lum = (a @ np.array([.3, .59, .11]))[..., None]
    a = lum + (a - lum) * .6                                                 # the colours shimmer through the ice
    ice = np.array(ramp(w, h, ((0, '#dfe6f8'), (.5, '#f1f0fb'), (1, '#dbe4f6'))).convert('RGB'), float)
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h))
    e = np.clip(np.hypot(X, Y) / 1.25, 0, 1)[..., None]                      # thicker at the edges
    a += (ice - a) * np.clip(.34 + .3 * e - clear, 0, 1)
    f = ferns(w, h, seed)
    g = np.asarray(blur(Image.fromarray((f * 255).astype('uint8')), 5), float) / 255
    a += (255 - a) * (np.clip(f * .7 + g * .5, 0, 1) * np.clip(.3 + .75 * e[..., 0], 0, 1))[..., None]
    sh = np.roll(np.roll(g, 3, 0), 3, 1)[..., None]
    a -= np.clip(sh - f[..., None], 0, 1) * np.array([34, 28, 12])
    rg = np.random.default_rng(seed)
    a += rg.normal(0, 3.2, (h, w, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    meta = os.path.join(OUT, 'pics.json')
    info = json.load(open(meta)) if os.path.exists(meta) else {}
    for k in ['s%d' % i for i in range(1, 14)] + ['cover']:
        if IDS and k not in IDS:
            continue
        im = globals()[k]().convert('RGB')
        im.save(os.path.join(OUT, k + '.webp'), quality=int(os.environ.get('Q', 86)), method=6)
        if k == 'cover':
            im.resize((400, 250), Image.LANCZOS).save(os.path.join(OUT, 'cover0.webp'), quality=60, method=6)
        else:                                                               # the spring house of sentence 3 comes out from under the winter one
            o = frost(s2_at_s3() if k == 's3' else im, int(k[1:]) + 3, .12 if k == 's3' else 0)
            o.resize((im.width * 3 // 4, im.height * 3 // 4), Image.LANCZOS).save(os.path.join(OUT, k + 'o.webp'), quality=64, method=6)
        info[k] = [im.width, im.height]
        print(k, im.size, os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024, 'KB', flush=True)
    if not IDS or 'sun' in IDS:                                             # the sun that melts the frost
        im = layer('sun', 1500)
        y, x = np.nonzero(np.array(im)[..., 3] > 60)
        cx, cy, r = (x.min() + x.max()) // 2, (y.min() + y.max()) // 2, max(x.max() - x.min(), y.max() - y.min()) // 2 + 4
        im.crop((cx - r, cy - r, cx + r, cy + r)).resize((300, 300)).save(os.path.join(OUT, 'sun.webp'), quality=84)
    if not IDS or 'model' in IDS:                                           # the picture of Ex. 1, for the page with the plan
        im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'easter', 'img', 'model.webp'))
        info['model'] = list(im.size)
    json.dump(info, open(meta, 'w'))
