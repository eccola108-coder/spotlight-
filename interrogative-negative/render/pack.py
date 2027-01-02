"""python pack.py RENDER_DIR PACK_DIR  — PNG → WebP. set.bin: the arch and the curtain; one block per play: the still, for every frame
only the part that differs from it (melted into it at the edges, so that no seam shows), and the shadows for the curtain."""
import sys, os, io, json, struct, ast, concurrent.futures as cf
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, maximum_filter, uniform_filter
src, dst = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(dst, exist_ok=True)
Q = int(os.environ.get('Q', 62))
NAMES = [a + b for a in ('band', 'cola', 'clowns', 'photo', 'tired') for b in ('', '_no')]
CW = 860                                                   # width of the curtain pictures: velvet is soft
meta = {}
for c in ast.parse(open(here + '/theatre.py').read()).body:
    if isinstance(c, ast.ClassDef):
        d = {}
        for x in c.body:
            if isinstance(x, ast.Assign):
                t, v = x.targets[0], x.value
                if isinstance(t, ast.Tuple) and isinstance(v, ast.Tuple) and all(isinstance(e, ast.Constant) for e in v.elts):
                    d.update({a.id: b.value for a, b in zip(t.elts, v.elts)})
                elif getattr(t, 'id', '') == 'box':
                    d['box'] = [e.value for e in v.elts]
        meta[c.name] = {**next((meta[b.id] for b in c.bases if getattr(b, 'id', '') in meta), {}), **d}


def rich(a):
    """A gentle S-curve and a little more colour, so that nothing looks washed out."""
    c = a[..., :3] / 255
    c = c + (c * c * (3 - 2 * c) - c) * .26
    l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    return np.dstack([np.clip(l + (c - l) * 1.06, 0, 1) * 255, a[..., 3]])


load = lambda f: rich(np.array(Image.open(f).convert('RGBA')).astype(float))
im8 = lambda a: Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'))


def webp(im, q, aq=80):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, alpha_quality=aq, method=5)
    return b.getvalue()


def write(n, blobs):
    with open(f'{dst}/{n}.bin', 'wb') as f:
        f.write(struct.pack('<I', len(blobs)) + b''.join(struct.pack('<I', len(b)) for b in blobs) + b''.join(blobs))
    return sum(map(len, blobs))


def scenery():
    a = load(f'{src}/arch.png')
    a[a[..., 3] < 2] = 0
    H, W = a.shape[:2]
    l, t, r, b = json.load(open(f'{src}/hole.json'))
    blobs, n = [webp(im8(a), 88, 92)], 0
    while os.path.exists(f'{src}/curtain_{n:02d}.png'):
        c = im8(load(f'{src}/curtain_{n:02d}.png'))
        blobs.append(webp(c.resize((CW, round(CW * c.height / c.width)), Image.LANCZOS), 74, 88))
        n += 1
    w, h = Image.open(f'{src}/band_still.png').size
    return dict(w=W, h=H, x=round(l * W), y=round(t * H), hw=w, hh=h, n=n), write('set', blobs)


def one(n):
    m = meta[n]
    sf = f'{src}/{n}_still.png'
    if not os.path.exists(sf):
        return n, None, None
    still = load(sf)[..., :3]
    H, W = still.shape[:2]
    blobs, boxes, miss = [webp(im8(still), 84)], [], 0
    l, t, _, _ = m['box']
    for i in range(m['N']):
        f, k = f'{src}/{n}_{i:02d}.png', None
        if not os.path.exists(f):
            miss += 1
        else:
            p = load(f)[..., :3]
            h, w = p.shape[:2]
            x0, y0 = min(W - w, round(l * W)), min(H - h, round(t * H))
            # the cut may be a pixel off: take the place where it fits the still best
            best = min(((np.abs(p[:6, 8:-8] - still[y:y + 6, x + 8:x + w - 8]).mean() + np.abs(p[8:-8, :6] - still[y + 8:y + h - 8, x:x + 6]).mean(), x, y) for x in range(max(0, x0 - 2), min(W - w, x0 + 2) + 1) for y in range(max(0, y0 - 2), min(H - h, y0 + 2) + 1)))
            x0, y0 = best[1:]
            s = still[y0:y0 + h, x0:x0 + w]
            d = uniform_filter(np.abs(p - s).max(-1), 5)   # single noisy points do not count
            on = np.zeros((h, w), bool)
            on[(9 if y0 else 0):(h - 9 if y0 + h < H else h), (9 if x0 else 0):(w - 9 if x0 + w < W else w)] = True
            k, core = (d > 7) & on, (d > 10) & on
            spots, c = label(maximum_filter(core, 5))      # nor do small lonely spots: only noise of the render
            core &= (np.bincount(spots[core], minlength=c + 1) > 260)[spots]
            spots, c = label(k)
            keep = np.zeros(c + 1, bool)
            keep[spots[core]] = True
            keep[0] = False
            k = keep[spots]
        if k is None or not k.any():
            boxes.append(None)
            blobs.append(webp(Image.new('RGB', (1, 1)), 50))
            continue
        k = np.clip(gaussian_filter(maximum_filter(k.astype(float), 9), 2.2) * 1.25, 0, 1)
        # a soft shadow may go on beyond the part that was rendered: there it fades out instead of ending in a line; real things stay whole
        gx, gy = np.arange(w), np.arange(h)
        fx = np.minimum(gx / 90 if x0 else 1e9, (w - 1 - gx) / 90 if x0 + w < W else 1e9) * np.ones(w)
        fy = np.minimum(gy / 60 if y0 else 1e9, (h - 1 - gy) / 60 if y0 + h < H else 1e9) * np.ones(h)
        fade = np.clip(np.minimum(fx[None], fy[:, None]), 0, 1)
        fade = fade * fade * (3 - 2 * fade)
        hue = (p - s) - (p - s).mean(-1, keepdims=True)           # a shadow only darkens, a thing has another colour
        hue = uniform_filter(np.abs(hue).max(-1), 5)
        thing = np.clip(np.maximum(gaussian_filter(maximum_filter(d, 21), 5) - 34, (gaussian_filter(maximum_filter(hue, 21), 5) - 13) * 2) / 30, 0, 1)
        k = k * np.maximum(fade, thing)
        ys, xs = np.where(k > .004)
        X0, X1, Y0, Y1 = xs.min() // 2 * 2, min(w, xs.max() + 2), ys.min() // 2 * 2, min(h, ys.max() + 2)
        mix = s * (1 - k[..., None]) + p * k[..., None]
        blobs.append(webp(im8(mix[Y0:Y1, X0:X1]), Q))
        boxes.append([int(X0 + x0), int(Y0 + y0), int(X1 - X0), int(Y1 - Y0)])
    sh = 0
    if not n.endswith('_no'):                              # shadows: one dark colour, only the alpha matters
        while os.path.exists(f'{src}/{n}_m{sh:02d}.png'):
            a = np.array(Image.open(f'{src}/{n}_m{sh:02d}.png').convert('RGBA'))[..., 3].astype(float)
            a = gaussian_filter(a, 1.1)
            o = np.zeros((*a.shape, 4))
            o[..., :3], o[..., 3] = (58, 12, 28), a
            blobs.append(webp(im8(o), 40, 70))
            sh += 1
    open(f'{dst}/{n}_t.webp', 'wb').write(webp(im8(still).resize((380, round(380 * H / W)), Image.LANCZOS), 80))
    return n, (write(n, blobs), miss), dict(w=W, h=H, n=m['N'], fps=m['FPS'], mode=m.get('MODE', 'loop'), at=m['STILL'], sh=sh, box=boxes)


if __name__ == '__main__':
    st, size = scenery()
    print('set', size // 1000, 'KB', st)
    with cf.ProcessPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
        res = list(ex.map(one, NAMES))
    json.dump(dict(set=st, **{n: i for n, r, i in res if r}), open(dst + '/clips.json', 'w'))
    for n, r, i in res:
        print(n, 'nothing yet' if r is None else f'{r[0] // 1000} KB, {i["sh"]} shadows' + (f' ({r[1]} frames missing)' if r[1] else ''))
