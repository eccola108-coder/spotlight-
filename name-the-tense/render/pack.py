"""python pack.py RENDER_DIR PACK_DIR  — PNG → per clip one block of WebP: the still and its shadow, the bare wood and its shadow,
and for every frame only the part that differs from the still (melted into it at the edges, so that no seam shows)."""
import sys, os, io, json, struct, ast, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, label, maximum_filter, uniform_filter
src, dst = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(dst, exist_ok=True)
NAMES = 'cover park what tv went you home lost looking park_autumn park_winter park_spring'.split()
WOOD = 'park what went you home lost looking'.split()
THUMB = 'park tv went home'.split()
W, H = 1120, 896
Q = int(os.environ.get('Q', 62))
meta = {}
for c in ast.parse(open(here + '/worlds.py').read()).body:
    if isinstance(c, ast.ClassDef):
        d = {}
        for x in c.body:
            if isinstance(x, ast.Assign) and isinstance(x.targets[0], ast.Tuple) and all(isinstance(e, ast.Constant) for e in getattr(x.value, 'elts', [0])):
                d.update({t.id: e.value for t, e in zip(x.targets[0].elts, x.value.elts)})
        base = next((meta[b.id] for b in c.bases if isinstance(b, ast.Name) and b.id in meta), {})
        meta[c.name] = {**base, **d}


def rich(a):
    """A gentle S-curve and a little more colour, so that nothing looks washed out."""
    c = a[..., :3] / 255
    c = c + (c * c * (3 - 2 * c) - c) * .3
    l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    return np.dstack([np.clip(l + (c - l) * 1.06, 0, 1) * 255, a[..., 3]])


def load(f):
    a = np.array(Image.open(f).convert('RGBA')).astype(float)
    a[a[..., 3] < 2] = 0
    return rich(a)


def soft(f):
    """The shadow rendered by itself: a small soft layer that melts away at the picture's edges."""
    a = np.array(Image.open(f).convert('RGBA').resize((280, 224)))[..., 3].astype(float)
    a = np.clip((gaussian_filter(a, .8) - 4.6) * 255 / 250.4, 0, 255)
    x, y = (np.arange(280) + .5) / 280, (np.arange(224) + .5) / 224
    a *= np.clip(np.minimum(x, 1 - x) / .07, 0, 1)[None] * np.clip((1 - y) / .05, 0, 1)[:, None]
    o = np.zeros((224, 280, 4), 'uint8')
    o[..., 3] = a.round()
    return Image.fromarray(o)


im8 = lambda a: Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'))


def webp(im, q, aq=80):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, alpha_quality=aq, method=5)
    return b.getvalue()


def one(n):
    m = meta[n]
    season = n.startswith('park_')
    first = 12 if n == 'park_winter' else 0
    idx = range(first, first + 12) if season else range(m['N'])
    sf = f'{src}/{n}_still.png'
    if not os.path.exists(sf):
        sf = next((f'{src}/{n}_{i:02d}.png' for i in idx if os.path.exists(f'{src}/{n}_{i:02d}.png')), None)
        if not sf:
            return n, None, 0
    still = load(sf)
    sh = lambda f: soft(f) if os.path.exists(f) else Image.new('RGBA', (280, 224))
    shadow = sh(f'{src}/{n}_still_s.png')
    blobs = [webp(im8(still), 84, 90), webp(shadow, 60, 100)]
    info = dict(w=W, h=H, n=len(idx), fps=m['FPS'], mode='loop' if season else m['MODE'], at=m['STILL'], box=[])
    if n == 'park':
        info['from'] = 12
    elif season:
        info['from'] = 0
    if m['MODE'] == 'intro':
        info['intro'] = m['INTRO']
    wood = None
    if n in WOOD and os.path.exists(f'{src}/{n}_raw.png'):
        wood = load(f'{src}/{n}_raw.png')
        blobs += [webp(im8(wood), 82, 90), webp(sh(f'{src}/{n}_raw_s.png'), 60, 100)]
        info['raw'] = 1
    miss = 0
    pre = lambda a: np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3:]])
    sp = pre(still)
    bx = m.get('box')
    for i in idx:
        f = f'{src}/{n}_{i:02d}.png'
        if not os.path.exists(f):
            miss += 1
            info['box'].append(None)
            blobs.append(webp(Image.new('RGBA', (1, 1)), 50))
            continue
        a = load(f)
        p = pre(a)
        d = np.abs(p - sp).max(-1)
        d = uniform_filter(d, 5)                                   # single noisy points do not count
        x0, y0, x1, y1 = [round(v * s) for v, s in zip(BOX[n], (W, H, W, H))]
        on = np.zeros((H, W), bool)
        on[y0 + 9:y1 - 9 if y1 < H else H, x0 + (9 if x0 else 0):x1 - 9 if x1 < W else W] = True
        k = (d > 7) & on
        core = (d > 10) & on                                       # nor do small lonely spots: only noise of the render
        spots, c = label(maximum_filter(core, 5))
        core &= (np.bincount(spots[core], minlength=c + 1) > 260)[spots]
        spots, c = label(k)                                        # what hangs together with a real movement stays, soft shadow and all
        keep = np.zeros(c + 1, bool)
        keep[spots[core]] = True
        keep[0] = False
        k = keep[spots]
        if not k.any():
            info['box'].append(None)
            blobs.append(webp(Image.new('RGBA', (1, 1)), 50))
            continue
        k = gaussian_filter(maximum_filter(k.astype(float), 9), 2.2)
        k = np.clip(k * 1.25, 0, 1)
        ys, xs = np.where(k > .004)
        X0, X1, Y0, Y1 = xs.min() // 2 * 2, min(W, xs.max() + 2), ys.min() // 2 * 2, min(H, ys.max() + 2)
        mix = sp * (1 - k[..., None]) + p * k[..., None]
        out = np.dstack([mix[..., :3] * 255 / np.maximum(mix[..., 3:], 1), mix[..., 3:]])
        blobs.append(webp(im8(out[Y0:Y1, X0:X1]), Q, 76))
        info['box'].append([int(X0), int(Y0), int(X1 - X0), int(Y1 - Y0)])
    with open(f'{dst}/{n}.bin', 'wb') as f:
        f.write(struct.pack('<I', len(blobs)) + b''.join(struct.pack('<I', len(b)) for b in blobs) + b''.join(blobs))
    if n in THUMB:
        open(f'{dst}/{n}_live.webp', 'wb').write(webp(im8(still).resize((560, 448), Image.LANCZOS), 82, 92))
        if wood is not None:
            open(f'{dst}/{n}_wood.webp', 'wb').write(webp(im8(wood).resize((560, 448), Image.LANCZOS), 82, 92))
    if n == 'what' and wood is not None:                          # the second dialogue is shown as the open house; as wood it is still shut
        open(f'{dst}/tv_wood.webp', 'wb').write(webp(im8(wood).resize((560, 448), Image.LANCZOS), 82, 92))
    return n, (sum(map(len, blobs)), miss), info


BOX = {}
for c in ast.parse(open(here + '/worlds.py').read()).body:
    if isinstance(c, ast.ClassDef):
        for x in c.body:
            if isinstance(x, ast.Assign) and getattr(x.targets[0], 'id', '') == 'box':
                BOX[c.name] = [e.value for e in x.value.elts]
        if c.name not in BOX and c.bases and getattr(c.bases[0], 'id', '') in BOX:
            BOX[c.name] = BOX[c.bases[0].id]

with cf.ProcessPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
    res = list(ex.map(one, NAMES))
json.dump({n: i for n, r, i in res if r}, open(dst + '/clips.json', 'w'))
for n, r, i in res:
    print(n, 'nothing yet' if r is None else f'{r[0] // 1000} KB' + (f' ({r[1]} frames missing)' if r[1] else ''))
