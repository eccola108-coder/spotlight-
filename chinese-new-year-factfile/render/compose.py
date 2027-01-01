"""Raw renders -> img/*.webp and img/pano.json: colour, the painted silk sky, mist, glow of the fireworks.
    python compose.py <raw> <img> [all|close|pano|roller]"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'chinese-new-year', 'render')]
from grade import grade, ramp, rgb

F, OUT = sys.argv[1], sys.argv[2]
what = sys.argv[3] if len(sys.argv) > 3 else 'all'
Q = int(os.environ.get('Q', '90'))
os.makedirs(OUT, exist_ok=True)
GOLD = [(0, '#f0b036'), (.3, '#fac750'), (.62, '#ffdf82'), (1, '#fff3c6')]
WINTER = [(0, '#dfc79a'), (.35, '#eedcb4'), (.7, '#f9edd0'), (1, '#fffaf0')]
DUSK = [(0, '#3b2a74'), (.3, '#6a3f8c'), (.55, '#b25f86'), (.78, '#ec9a76'), (1, '#f8c684')]
NIGHT = [(0, '#1b1b52'), (.35, '#332a72'), (.62, '#6a3f86'), (.8, '#b0607f'), (1, '#e0907a')]
SKY = {1: GOLD, 2: GOLD, 3: GOLD, 4: GOLD, 5: NIGHT, 6: DUSK, 7: DUSK}
MID = {1: [.5, .47], 2: [.5, .5], 3: [.52, .52], 4: [.5, .5], 5: [.5, .5], 6: [.47, .47], 7: [.5, .5]}        # what stays in sight when the picture is cut
HOT = {1: [.62, .4], 2: [.5, .52], 3: [.53, .47], 4: [.47, .55], 5: [.5, .4], 6: [.33, .4], 7: [.5, .58]}     # where the new thing is
WHERE = {1: -21, 2: -12.5, 3: -4.9, 4: 1.5, 5: 6.5, 6: 14.1, 7: 21.7}
WIDTH = 51.0


def pinkgrade(a, sat):
    """As grade(), but pink blossom stays pink."""
    a = a + .12 * (a - .5) * 4 * a * (1 - a) * .9
    a = a * np.array([1.0, .985, 1.035], np.float32)
    g = a @ np.array([.2126, .7152, .0722], np.float32)
    return np.clip(g[..., None] + (a - g[..., None]) * sat, 0, 1)


def load(p):
    b = np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255
    return b[..., :3], b[..., 3]


def calm_alpha(a, top=0):
    """Far things dissolve in the silk: takes the grain out of the wide soft parts, leaves every sharp edge."""
    soft = ((a > .02) & (a < .98)).astype(np.float32)
    k = max(5, int(a.shape[1] / 110))
    wide = np.clip((nd.uniform_filter(soft, 2 * k + 1) - .5) * 4, 0, 1)
    wide = nd.gaussian_filter(wide, k / 2) * np.clip((np.arange(len(a))[:, None] / len(a) - top) / .03 + 1, 0, 1)      # not the thin twigs above
    return a * (1 - wide) + nd.gaussian_filter(a, k * .7) * wide


def silk(h, w, seed=1, amount=.012):
    """Threads and faint clouds of old silk."""
    rg = np.random.default_rng(seed)
    n = rg.normal(0, 1, (h, 1)) * .2 + rg.normal(0, 1, (1, w)) * .2
    c = nd.zoom(rg.normal(0, 1, (7, max(3, 7 * w // h))), (h / 7, w / max(3, 7 * w // h)), order=3)[:h, :w]
    return (1 + amount * n * .6 + amount * 1.6 * c[..., None][..., 0])[..., None]


def put(rgb_, a, bg):
    return np.clip(rgb_ * a[..., None] + bg * (1 - a[..., None]), 0, 1)


def stars(bg, n, seed=4, top=.5):
    rg = np.random.default_rng(seed)
    h, w = bg.shape[:2]
    s = np.zeros((h, w), np.float32)
    y, x = (rg.uniform(0, 1, n) ** 1.3 * top * h).astype(int), (rg.uniform(0, 1, n) * w).astype(int)
    s[y, x] = rg.uniform(.3, 1, n)
    k = max(1, h / 1050)
    s = (nd.gaussian_filter(s, k) * 4.5 + nd.gaussian_filter(s, 3 * k) * 6) * k * k
    return np.clip(bg + s[..., None] * rgb('#fff2cf'), 0, 1)


def bloom(c, src, a, k, W=(.12, .3, .75)):
    """Light around the fireworks."""
    L = src * a[..., None]
    g = sum(np.stack([nd.gaussian_filter(L[..., i], s) for i in range(3)], -1) * w for s, w in zip((k, k * 3.5, k * 11), W))
    return 1 - (1 - np.clip(c, 0, 1)) * (1 - np.clip(g, 0, 1))


def save(c, name, q=Q):
    c = np.clip(c * 255 + np.random.default_rng(1).uniform(-.5, .5, c.shape) + .5, 0, 255).astype(np.uint8)
    Image.fromarray(c).save(f'{OUT}/{name}.webp', quality=q, method=6, alpha_quality=90)


def close(i):
    c1, a1 = load(f'{F}/p{i}1.png')
    c0, a0 = load(f'{F}/p{i}0.png')
    h, w = a1.shape
    y = np.arange(h)[:, None] / h * np.ones((1, w))
    bg = ramp(SKY[i], np.clip(y / .66, 0, 1)) * silk(h, w, i)
    b0 = ramp(WINTER, np.clip(y / .62, 0, 1)) * silk(h, w, i) if i == 1 else bg
    if i >= 5:
        bg = b0 = stars(bg, 150 if i == 5 else 60, i, .5 if i == 5 else .22)
    sat = {1: 1.16}.get(i, 1.14)
    A = put(pinkgrade(c1, 1.2) if i == 1 else grade(c1, sat), calm_alpha(a1), bg)
    g0 = grade(c0, 1.06 if i == 1 else sat)
    if i == 1:                                                       # cold light of the winter
        g0 = np.clip(g0 * np.array([.97, 1.0, 1.07], np.float32), 0, 1)
    B = put(g0, calm_alpha(a0, .5 if i == 1 else 0), b0)
    if i == 5:
        m = np.clip(1 - a0 * 1.2, 0, 1) * a1                          # only what burns in the sky
        A = A + (put(grade(c1, 2.1), a1, bg) - A) * m[..., None]
        A = bloom(A, grade(c1, 2.4), m, w / 520, (.22, .55, 1.2))
    save(A, f'p{i}a')
    save(B, f'p{i}b', Q - 5)


def panosky(h, w):
    y = np.arange(h)[:, None] / h * np.ones((1, w))
    x = np.arange(w)[None] / w * np.ones((h, 1))
    t = np.clip((x - .47) / .27, 0, 1)
    t = (t * t * (3 - 2 * t))[..., None]
    day = ramp(GOLD, np.clip(y / .72, 0, 1))
    eve = ramp(DUSK, np.clip(y / .78, 0, 1))
    mid = ramp([(0, '#d98a4e'), (.4, '#f0a465'), (.8, '#ffd08a'), (1, '#ffe6ae')], np.clip(y / .75, 0, 1))
    c = np.where(t < .5, day + (mid - day) * np.clip(t * 2, 0, 1), mid + (eve - mid) * np.clip(t * 2 - 1, 0, 1))
    s = stars(c, 110, 9, .3)
    c = c + (s - c) * np.clip(t * 2 - 1, 0, 1)
    return c * silk(h, w, 3, .01)


def pano():
    c1, a1 = load(f'{F}/pano1.png')
    c0, a0 = load(f'{F}/pano0.png')
    h, w = a1.shape
    h0, w0 = a0.shape
    bg = panosky(h, w)
    x = np.arange(w)[None] / w
    # what burns in the sky = where the scroll with the fireworks differs from the one without them
    flat = lambda c, a: c * a[..., None] + .35 * (1 - a[..., None])
    up = np.asarray(Image.fromarray((np.clip(flat(c0, a0), 0, 1) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    sky_ = np.clip((np.abs(flat(c1, a1) - up).max(2) - .1) * 5, 0, 1) * (np.abs(x - .5 - WHERE[5] / WIDTH) < .19) * (np.arange(h)[:, None] / h < .5)
    A = put(grade(c1, 1.14), calm_alpha(a1), bg)
    A = bloom(A, grade(c1, 1.5), sky_, w / 1500)
    save(A, 'pano', Q - 3)
    small = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).resize((w0, h0), Image.LANCZOS), np.float32) / 255
    Image.fromarray((A * 255).astype(np.uint8)).resize((1300, int(1300 * h / w)), Image.LANCZOS).save(f'{OUT}/pano0.webp', quality=62, method=6)
    calm0 = calm_alpha(a0)                                           # the bare trees of the garden keep their twigs
    tw = np.clip((.18 - np.arange(w0)[None] / w0) / .01, 0, 1) * np.clip((np.arange(h0)[:, None] / h0 - .6) / .02, 0, 1)
    calm0 = calm0 + (a0 - calm0) * tw
    B = put(grade(c0, 1.14), calm0, np.asarray(Image.fromarray((np.clip(bg, 0, 1) * 255).astype(np.uint8)).resize((w0, h0), Image.LANCZOS), np.float32) / 255)
    miss = []
    X = np.arange(w0)[None] / w0 * np.ones((h0, 1))
    Y = np.arange(h0)[:, None] / h0 * np.ones((1, w0))
    half = {2: 4.4, 3: 3.2, 4: 2.6, 5: 9.5, 6: 5.2, 7: 3.1}
    for i in range(1, 8):
        mx = .5 + WHERE[i] / WIDTH
        if i == 1:                                                   # the whole garden and its mountains turn from winter to spring
            m = np.clip((.178 - X) / .02, 0, 1) * np.clip((.872 - Y) / .006, 0, 1)
        else:
            d = np.abs(small - B).max(2)
            d = nd.gaussian_filter(d, 1.2)
            m = np.clip((d - .035) * 22, 0, 1)
            m = np.clip(nd.gaussian_filter(nd.grey_dilation(m, 7), 2.0) * 1.15, 0, 1)
            inside = np.clip((half[i] / WIDTH - np.abs(X - mx)) / .006, 0, 1)
            m = m * inside * (np.clip((.63 - Y) / .02, 0, 1) if i == 5 else np.clip((Y - (.54 if i == 6 else .5)) / .02, 0, 1))
            if i == 5:                                                # the whole sky with its glow, soft at the edges
                m = np.clip((.196 - np.abs(X - mx)) / .03, 0, 1) * np.clip((.6 - Y) / .05, 0, 1)
                m = m * m * (3 - 2 * m)
            else:
                m = m * np.clip((.872 - Y) / .006, 0, 1)
            if i == 6:                                              # not the fireworks, not the drums
                m = m * np.clip((X - .678) / .004, 0, 1)
        ys, xs = np.where(m > .02)
        x0, x1, y0, y1 = max(0, xs.min() - 2), min(w0, xs.max() + 3), max(0, ys.min() - 2), min(h0, ys.max() + 3)
        save(np.concatenate([B, m[..., None]], 2)[y0:y1, x0:x1], f'm{i}', 84)
        miss.append([round(v, 5) for v in (x0 / w0, y0 / h0, (x1 - x0) / w0, (y1 - y0) / h0)])
    seal = [[round(.5 + WHERE[i] / WIDTH, 4), .93] for i in range(1, 8)]
    return dict(size=[w, h], miss=miss, seal=seal)


if what in ('all', 'roller'):
    c, a = load(f'{F}/roller.png')
    save(np.concatenate([grade(c, 1.1), a[..., None]], 2), 'roller', 88)
if what in ('all', 'close'):
    for i in range(1, 8):
        if os.path.exists(f'{F}/p{i}1.png') and os.path.exists(f'{F}/p{i}0.png'):
            close(i)
if what in ('all', 'pano'):
    P = pano()
    w, h = Image.open(f'{F}/p11.png').size
    P.update(close=[w, h], mid=[MID[i] for i in range(1, 8)], hot=[HOT[i] for i in range(1, 8)])
    json.dump(P, open(f'{OUT}/pano.json', 'w'))
    print(P)
