"""python pack.py RENDER_DIR PACK_DIR  — PNG frames → one packed block of WebP per verb, plus small sheets for the gallery."""
import sys, os, io, json, struct, ast, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(dst, exist_ok=True)
NAMES = 'stop sleep die run walk dance swim shop write laugh study play cover'.split()
meta = {}
SH = (200, 160)                                                  # the shadow layer
for c in ast.parse(open(here + '/scenes.py').read()).body:
    if isinstance(c, ast.ClassDef) and c.name in NAMES:
        a = next(x for x in c.body if isinstance(x, ast.Assign) and isinstance(x.targets[0], ast.Tuple))
        n, fps, mode, still = [e.value for e in a.value.elts]
        meta[c.name] = dict(n=n, fps=fps, mode=mode, still=still)


def split(im):
    """A frame = the soft shadow (a small blurred layer) + the toy itself. Light files, no steps in the shadow."""
    a = np.array(im).astype(float)
    al, rgb = a[..., 3] / 255, a[..., :3]
    shade = (rgb.max(-1) < 12) & (al < .92)
    far = np.array(Image.fromarray(((~shade) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) == 0
    k = im.width / 800

    def blur(x, r):
        return np.array(Image.fromarray(np.clip(x * 255, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r * k))).astype(float) / 255
    num, den = al * far, far.astype(float)
    S = blur(num, 5) / np.maximum(blur(den, 5), .02)
    wide = blur(num, 22) / np.maximum(blur(den, 22), .004)
    w = np.clip(blur(den, 5) * 4, 0, 1)                      # under the toy: a guess from further away
    S = np.clip(S * w + wide * (1 - w), 0, .9)
    S = np.maximum(0, S - .018) / (1 - .018)
    small = SH
    sh = np.zeros((small[1], small[0], 4), 'uint8')
    sh[..., 3] = np.array(Image.fromarray((S * 255).astype('uint8')).resize(small, Image.BOX))
    S2 = np.array(Image.fromarray(sh[..., 3]).resize(im.size, Image.BILINEAR)).astype(float) / 255
    af = np.clip((al - S2) / (1 - S2), 0, 1)
    af[shade & (af < .07)] = 0
    col = np.clip(rgb * (al / np.maximum(af, 1e-3))[..., None], 0, 255)
    out = np.dstack([col, af * 255]).round().astype('uint8')
    out[af == 0] = 0
    return Image.fromarray(out), Image.fromarray(sh)


def soft(f):
    a = np.array(Image.open(f).convert('RGBA').resize(SH).filter(ImageFilter.GaussianBlur(.7)))
    a[..., :3] = 0
    a[..., 3] = np.clip((a[..., 3] - 4.6) * 255 / 250.4, 0, 255)
    return Image.fromarray(a)


def clean(im):
    """The outline comes a little grainy out of a short render: smooth it, and only it."""
    from scipy.ndimage import gaussian_filter as g
    a = np.array(im).astype(float)
    al = a[..., 3] / 255
    k = .85 * im.width / 800
    sa = g(al, k)
    sc = np.dstack([g(a[..., i] * al, k) for i in range(3)]) / np.maximum(sa, 1e-3)[..., None]
    e = np.clip(np.minimum(g(al, 1.1 * k), g(1 - al, 1.1 * k)) * 9, 0, 1)[..., None]
    sa = np.clip((sa - .5) * 1.25 + .5, 0, 1)
    out = np.dstack([a[..., :3] * (1 - e) + sc * e, (al * (1 - e[..., 0]) + sa * e[..., 0]) * 255])
    return Image.fromarray(np.clip(out, 0, 255).round().astype('uint8'))


def rich(im):
    """A gentle S-curve and a little more colour, so that nothing looks washed out."""
    a = np.array(im).astype(float) / 255
    c = a[..., :3]
    c = c + (c * c * (3 - 2 * c) - c) * .3
    l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    a[..., :3] = np.clip(l + (c - l) * 1.06, 0, 1)
    return Image.fromarray((a * 255).round().astype('uint8'))


def fade(im):
    """The sides and the bottom edge melt away here, in the pictures, so the page needs no heavy CSS mask."""
    a = np.array(im).astype(float)
    h, w = a.shape[:2]
    x, y = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h
    a[..., 3] *= np.clip(np.minimum(x, 1 - x) / .07, 0, 1)[None] * np.clip((1 - y) / .05, 0, 1)[:, None]
    a[a[..., 3] < .5] = 0
    return Image.fromarray(a.round().astype('uint8'))


def flat(toy, sh):
    b = sh.resize(toy.size, Image.BILINEAR)
    b.alpha_composite(toy)
    return b


def webp(im, q, aq=72):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, alpha_quality=aq, method=5)
    return b.getvalue()


def one(n):
    m = meta[n]
    fr = [f'{src}/{n}_{i:02d}.png' for i in range(m['n'])]
    have = [f for f in fr if os.path.exists(f)]
    test = len(have) < len(fr)
    rawf = f'{src}/{n}_raw.png'
    if not have:
        if not os.path.exists(rawf):
            return n, None
        have = [rawf]
    fr = [f if os.path.exists(f) else have[min(len(have) - 1, i * len(have) // len(fr))] for i, f in enumerate(fr)]
    small = lambda f: Image.open(f).convert('RGBA').resize((800, 640))
    ims = [small(f) for f in fr]
    shs = [f.replace('.png', '_s.png') for f in fr]                   # the shadow rendered by itself
    raw = Image.open(rawf).convert('RGBA') if os.path.exists(rawf) else ims[m['still']]
    pairs = [split(raw)] + [(i, soft(s)) if os.path.exists(s) else split(i) for i, s in zip(ims, shs)]
    pairs = [(rich(fade(clean(x))), fade(y)) for x, y in pairs]
    raw = flat(*pairs[0])
    ims = [flat(*q) for q in pairs[1:]]
    blobs = [webp(x, 76 if k == 0 else 63) for k, (x, _) in enumerate(pairs)] + [webp(y, 60, 100) for _, y in pairs]
    with open(f'{dst}/{n}.bin', 'wb') as f:
        f.write(struct.pack('<I', len(blobs)) + b''.join(struct.pack('<I', len(b)) for b in blobs) + b''.join(blobs))
    if n != 'cover':
        open(f'{dst}/{n}_raw.webp', 'wb').write(webp(raw.resize((300, 240), Image.LANCZOS), 82, 92))
        sh = Image.new('RGBA', (1200, 720))
        for k in range(12):
            sh.paste(ims[min(len(ims) - 1, round(k * len(ims) / 12)) if m['mode'] == 'loop' else round(k * (len(ims) - 1) / 11)].resize((300, 240), Image.LANCZOS), ((k % 4) * 300, k // 4 * 240))
        open(f'{dst}/{n}_live.webp', 'wb').write(webp(sh, 72, 90))
    return n, (sum(map(len, blobs)), test)


with cf.ProcessPoolExecutor(4) as ex:
    res = dict(ex.map(one, NAMES))
json.dump({n: meta[n] for n in NAMES}, open(dst + '/clips.json', 'w'))
for n, r in res.items():
    print(n, 'nothing yet' if r is None else f'{r[0] // 1000} KB' + (' (not all frames yet)' if r[1] else ''))
