"""Puts the May sky (or the evening sky) behind the rendered scenes, grades them softly and saves WebP,
each in two versions: in colour and as an old sepia photograph of the same size.
    python compose.py <folder with rendered png> <out folder> [id ...]"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SKY = {
    'day': [(0, '#7fb2e0'), (.32, '#a9cfee'), (.58, '#d8ebf4'), (.72, '#f8f1dc'), (1, '#f6e6c4')],
    'warm': [(0, '#9dbbe2'), (.3, '#c8d3ea'), (.5, '#f3dfd2'), (.68, '#fbdcae'), (1, '#f6d3a0')],
    'night': [(0, '#141b46'), (.28, '#24296a'), (.5, '#4a3d84'), (.64, '#9a5b8c'), (.74, '#e29a7e'), (1, '#b0708a')],
    'room': [(0, '#8dbfe6'), (.5, '#c8e2f2'), (1, '#f4f0dc')],
}
WHICH = dict(s13='night', s15='warm', s8='room', s10='room', cover='day')


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def sky(w, h, kind, seed=1):
    st = SKY[kind]
    y = np.linspace(0, 1, h)
    g = np.stack([np.interp(y, [s[0] for s in st], [rgb(s[1])[k] for s in st]) for k in range(3)], 1)[:, None, :].repeat(w, 1)
    X, Y = np.meshgrid(np.linspace(0, 1, w), y)
    if kind == 'night':
        rg = np.random.default_rng(4)
        for i in range(int(w * h / 9000)):
            x, yy, b = rg.integers(0, w - 2), int(h * .6 * rg.uniform(0, 1) ** 1.3), rg.uniform(.15, .8)
            g[yy:yy + 2, x:x + 2] += 150 * b
    else:
        d = np.hypot((X - .16) * w / h, Y - .1)
        g += (255 - g) * (np.exp(-(d / .5) ** 2) * (.42 if kind != 'room' else .2))[..., None]
        rg = np.random.default_rng(seed)                                    # thin high clouds
        n = np.zeros((h, w))
        for o in (3, 6, 12, 24):
            q = Image.fromarray((rg.uniform(0, 1, (o * 2, o)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
            n += np.asarray(q, float) / 255 / o
        n = (n - n.min()) / (n.max() - n.min())
        g += (255 - g) * (np.clip(n - .55, 0, 1) * 1.1 * np.clip(1.1 - Y * 1.5, 0, 1))[..., None]
    return np.clip(g, 0, 255)


def grade(a, kind):
    x = np.clip(a, 0, 255) / 255
    lum = (x @ np.array([.3, .59, .11]))[..., None]
    night = kind == 'night'
    x = lum + (x - lum) * (1.06 if night else 1.02)
    x = np.clip(x, 0, 1) ** (.9 if night else .95)
    x = x + .07 * np.sin((x - .5) * np.pi) * x * (1 - x) * 4                # a little more contrast, no pale picture
    im = Image.fromarray((np.clip(x, 0, 1) * 255).astype('uint8'))
    w = im.width
    hi = Image.fromarray((np.clip((x - (.6 if night else .8)) / (.4 if night else .2), 0, 1) ** 1.5 * 255).astype('uint8'))
    k = .34 if night else .1
    b1, b2 = [np.asarray(hi.filter(ImageFilter.GaussianBlur(w * r)), float) / 255 for r in (.01, .04)]
    y = 1 - (1 - np.asarray(im, float) / 255) * (1 - b1 * k * .6) * (1 - b2 * k)
    return Image.fromarray((np.clip(y, 0, 1) * 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.5, 50, 2))


def sepia(im, seed=3):
    """An old photograph: brown tones, soft corners, grain, a few scratches."""
    a = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(im.width * .0009)), float) / 255
    a = np.clip((a - .02) / .96, 0, 1)
    a = .1 + .84 * (a + .1 * np.sin((a - .5) * np.pi) * a * (1 - a) * 4)
    h, w = a.shape
    Y, X = np.mgrid[0:h, 0:w]
    d = np.hypot((X / w - .5) * 2, (Y / h - .5) * 2)
    a = a * (1 - .26 * np.clip(d - .55, 0, 1) ** 1.5)
    rg = np.random.default_rng(seed)
    gr = Image.fromarray((rg.normal(.5, .16, (h // 2, w // 2)).clip(0, 1) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
    a = a + (np.asarray(gr, float) / 255 - .5) * .075
    dark, mid, light = rgb('#3a2414'), rgb('#a98258'), rgb('#f7e9cb')
    a = np.clip(a, 0, 1)[..., None]
    out = np.where(a < .5, dark + (mid - dark) * a * 2, mid + (light - mid) * (a - .5) * 2)
    for i in range(5):
        x = int(rg.uniform(.05, .95) * w)
        y0, ln = int(rg.uniform(0, .7) * h), int(rg.uniform(.08, .3) * h)
        xs = (x + np.cumsum(rg.normal(0, .25, ln))).astype(int).clip(0, w - 2)
        ys = np.arange(y0, y0 + ln).clip(0, h - 1)
        out[ys, xs] += 32
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'))


def flat(path, kind, seed=1):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im, float)
    al = a[..., 3:] / 255
    if kind == 'night':                                                     # the rays of the salute glow in colour, not white
        Y, X = np.mgrid[0:im.height, 0:im.width] / np.array([im.height, im.width])[:, None, None]
        k = np.clip((.49 - Y) / .05, 0, 1) * np.clip(1 - np.clip(np.abs(X - .5) - .3, 0, 1) / .05 * (Y > .33), 0, 1)
        c = a[..., :3]
        lum = c.max(2, keepdims=True)
        k = k * np.clip((lum[..., 0] - 205) / 30, 0, 1) * np.clip((c.min(2) - 45) / 50, 0, 1)      # only the pale rays, not the tower behind them
        a = np.concatenate([np.clip(lum + (c - lum) * (1 + 1.15 * k[..., None]), 0, 255), a[..., 3:]], 2)
    return sky(im.width, im.height, kind, seed) * (1 - al) + a[..., :3] * al


if __name__ == '__main__':
    src, out, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
    os.makedirs(out, exist_ok=True)
    meta = os.path.join(out, 'pics.json')
    info = json.load(open(meta)) if os.path.exists(meta) else {}
    for p in sorted(glob.glob(os.path.join(src, '*.png'))):
        k = os.path.splitext(os.path.basename(p))[0]
        if ids and k not in ids:
            continue
        kind = WHICH.get(k, 'day')
        im = grade(flat(p, kind, len(k) * 7 + ord(k[-1])), kind)
        if k == 'tv':
            im.save(os.path.join(src, '..', 'tv.png')) if not os.environ.get('TVOUT') else im.save(os.environ['TVOUT'])
            continue
        q = int(os.environ.get('Q', 84))
        im.save(os.path.join(out, k + '.webp'), quality=q, method=6)
        if k != 'cover':
            sepia(im).resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS).save(os.path.join(out, k + 'o.webp'), quality=72, method=6)
        info[k] = [im.width, im.height]
        print(k, im.size, os.path.getsize(os.path.join(out, k + '.webp')) // 1024, 'KB')
        if k == 'cover':
            im.resize((400, round(400 * im.height / im.width)), Image.LANCZOS).save(os.path.join(out, 'cover0.webp'), quality=60, method=6)
    if not ids or 'model' in ids:                                          # the picture of Ex. 1, for the page with the plan
        im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'chinese-new-year-factfile', 'img', 'pano.webp')).convert('RGB')
        im = im.resize((3000, round(3000 * im.height / im.width)), Image.LANCZOS)
        im.save(os.path.join(out, 'model.webp'), quality=78, method=6)
        info['model'] = list(im.size)
    json.dump(info, open(meta, 'w'))
