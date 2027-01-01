"""Puts the spring sky (or the night, or the sunrise) behind the rendered scenes, grades them softly and saves WebP,
each in two versions: in colour and as a pencil drawing that the pupil's sentence paints.
    python compose.py <folder with rendered png> <out folder> [id ...]"""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SKY = {
    'day': [(0, '#7fb6e2'), (.3, '#a9d1ef'), (.52, '#d6eaf4'), (.66, '#f9eede'), (1, '#f8e4cc')],
    'warm': [(0, '#9dbfe6'), (.28, '#c6d6ee'), (.48, '#f5dfd8'), (.64, '#fce0b8'), (1, '#f8d6a8')],
    'dawn': [(0, '#86aee0'), (.16, '#b3c2e8'), (.28, '#e9c3d0'), (.39, '#fbbf98'), (.5, '#ffc470'), (.66, '#ffd890'), (1, '#ffe3b0')],
    'night': [(0, '#121a44'), (.3, '#202a68'), (.52, '#3b3f86'), (.64, '#6d5a96'), (.74, '#b9827f'), (1, '#8a6a80')],
    'room': [(0, '#8dbfe6'), (.5, '#c8e2f2'), (1, '#f4f0dc')],
}
WHICH = dict(s3='dawn', s5='room', s6='room', s7='night', s8='room', s9='room', s13='warm', cover='day')


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def sky(w, h, kind, seed=1):
    st = SKY[kind]
    y = np.linspace(0, 1, h)
    g = np.stack([np.interp(y, [s[0] for s in st], [rgb(s[1])[k] for s in st]) for k in range(3)], 1)[:, None, :].repeat(w, 1)
    X, Y = np.meshgrid(np.linspace(0, 1, w), y)
    if kind == 'night':
        rg = np.random.default_rng(4)
        for i in range(int(w * h / 8000)):
            x, yy, b = rg.integers(0, w - 3), int(h * .6 * rg.uniform(0, 1) ** 1.3), rg.uniform(.15, .85) ** 1.5
            r = 3 if b > .6 else 2
            g[yy:yy + r, x:x + r] += 170 * b
        return np.clip(g, 0, 255)
    if kind == 'dawn':                                                      # the sun rises behind the hills by the church
        d = np.hypot((X - .385) * w / h, Y - .487)
        a = np.arctan2(Y - .487, (X - .385) * w / h)
        ray = np.clip(np.sin(a * 15 + .4) * 2.2, 0, 1)
        g += (np.array([255, 240, 188]) - g) * np.clip(np.exp(-(d / .11) ** 2) * .9 + np.exp(-(d / .5) ** 2) * (.12 + .42 * ray), 0, 1)[..., None]
        g += (np.array([255, 253, 236]) - g) * np.clip((.046 - d) / .003, 0, 1)[..., None]
    d = np.hypot((X - .16) * w / h, Y - .1)
    g += (255 - g) * (np.exp(-(d / .5) ** 2) * (.4 if kind in ('day', 'warm') else .15))[..., None]
    rg = np.random.default_rng(seed)                                        # thin high clouds
    n = np.zeros((h, w))
    for o in (3, 6, 12, 24):
        q = Image.fromarray((rg.uniform(0, 1, (o * 2, o)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        n += np.asarray(q, float) / 255 / o
    n = (n - n.min()) / (n.max() - n.min())
    g += (255 - g) * (np.clip(n - (.55 if kind != 'dawn' else .7), 0, 1) * 1.1 * np.clip(1.1 - Y * 1.5, 0, 1) * (kind != 'dawn'))[..., None]
    return np.clip(g, 0, 255)


def grade(a, kind):
    x = np.clip(a, 0, 255) / 255
    lum = (x @ np.array([.3, .59, .11]))[..., None]
    night = kind == 'night'
    x = lum + (x - lum) * .98
    x = np.clip(x, 0, 1) ** (.78 if night else .97)
    x = x + .09 * np.sin((x - .5) * np.pi) * x * (1 - x) * 4                # a little more contrast, no pale picture
    im = Image.fromarray((np.clip(x, 0, 1) * 255).astype('uint8'))
    w = im.width
    hi = Image.fromarray((np.clip((x - (.72 if night else .82)) / (.28 if night else .18), 0, 1) ** 1.5 * 255).astype('uint8'))
    k = .42 if night else .08                                               # the candles shine
    b1, b2 = [np.asarray(hi.filter(ImageFilter.GaussianBlur(w * r)), float) / 255 for r in (.008, .035)]
    y = 1 - (1 - np.asarray(im, float) / 255) * (1 - b1 * k * .6) * (1 - b2 * k)
    return Image.fromarray((np.clip(y, 0, 1) * 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.5, 50, 2))


def pencil(im, seed=3, night=False):
    """A drawing with a soft pencil on white paper: lines where the picture changes, light strokes in the shade."""
    im = im.filter(ImageFilter.MedianFilter(3))
    w, h = im.size
    bl = lambda q, r: q.filter(ImageFilter.GaussianBlur(w * r))
    g = im.convert('L')
    a = np.asarray(g, float) / 255
    if night:                                                               # the dark picture is drawn as light as the others
        a = a ** .5
        g = Image.fromarray((a * 255).astype('uint8'))
    line = np.ones_like(a)
    for r, p in ((.0011, 1.5), (.0028, 1.3)):
        b = np.asarray(bl(g, r), float) / 255
        line = np.minimum(line, np.clip(a / (b + .02) + .02, 0, 1) ** (p * 3))
    c = np.asarray(bl(im, .0009), float) / 255                              # lines between two colours of the same lightness
    dx, dy = [np.abs(np.roll(c, -2, k) - np.roll(c, 2, k)).max(2) for k in (1, 0)]
    e = np.hypot(dx, dy)
    e[:3] = e[-3:] = 0
    e[:, :3] = e[:, -3:] = 0
    many = np.asarray(Image.fromarray((np.clip(e / .2, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(w * .009)), float) / 255
    soft = 1 - .5 * np.clip((many - .46) / .3, 0, 1)                         # leaves, blossom and grass are only hinted at
    line = np.minimum(line, 1 - .82 * np.clip((e - .07) / .34, 0, 1) ** .8)
    line = 1 - (1 - line) * soft
    rg = np.random.default_rng(seed)
    st = np.asarray(Image.fromarray((rg.uniform(0, 1, (h, w)) * 255).astype('uint8')), float) / 255
    k = max(3, int(w * .011))                                               # slanting strokes
    s = np.zeros_like(st)
    for i in range(-k, k + 1):
        s += np.roll(np.roll(st, i, 0), -int(i * 1.3), 1)
    s = (s - s.mean()) / s.std()
    tone = np.asarray(bl(g, .004), float) / 255
    dark = np.clip(.84 - tone, 0, 1)
    hatch = 1 - np.clip(dark * (.5 + .27 * s), 0, .5)
    gr = rg.normal(0, .02, a.shape)
    v = np.clip(line * hatch + gr * (1.3 - hatch), 0, 1)[..., None]
    ink, paper = rgb('#4b4448'), rgb('#fffdf8')
    return Image.fromarray(np.clip(ink + (paper - ink) * v, 0, 255).astype('uint8'))


def flat(path, kind, seed=1):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im, float)
    al = a[..., 3:] / 255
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
        im.save(os.path.join(out, k + '.webp'), quality=int(os.environ.get('Q', 84)), method=6)
        if k != 'cover':
            o = pencil(im, 3, kind == 'night').resize((im.width * 3 // 4, im.height * 3 // 4), Image.LANCZOS)
            o.save(os.path.join(out, k + 'o.webp'), quality=70, method=6)
        else:
            im.resize((400, round(400 * im.height / im.width)), Image.LANCZOS).save(os.path.join(out, 'cover0.webp'), quality=60, method=6)
        info[k] = [im.width, im.height]
        print(k, im.size, os.path.getsize(os.path.join(out, k + '.webp')) // 1024, 'KB')
    if not ids or 'model' in ids:                                          # the picture of Ex. 1, for the page with the plan
        im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'chinese-new-year-factfile', 'img', 'pano.webp')).convert('RGB')
        im = im.resize((3000, round(3000 * im.height / im.width)), Image.LANCZOS)
        im.save(os.path.join(out, 'model.webp'), quality=78, method=6)
        info['model'] = list(im.size)
    json.dump(info, open(meta, 'w'))
