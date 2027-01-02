"""python pack.py RENDER_DIR PACK_DIR  — PNG → WebP. One block per room: the still picture and, for every frame, only the part that differs from it
(melted into it at the edges, so that no seam shows); s_… is the same room small, for the house. house.bin: the front of the house and the ball."""
import sys, os, io, json, struct, ast, concurrent.futures as cf
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, maximum_filter, uniform_filter
src, dst = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(dst, exist_ok=True)
Q, QS, SW = int(os.environ.get('Q', 60)), int(os.environ.get('QS', 62)), 480
NAMES = ['card', 'decorate', 'drums', 'loud']
meta = {}


def read(file):
    """N, NC, FPS, box of every scene, from the class attributes."""
    meta.clear()
    for c in ast.parse(open(file).read()).body:
        if isinstance(c, ast.ClassDef):
            d = {}
            for x in c.body:
                if isinstance(x, ast.Assign):
                    t, v = x.targets[0], x.value
                    if isinstance(t, ast.Tuple) and isinstance(v, ast.Tuple) and all(isinstance(e, ast.Constant) for e in v.elts):
                        d.update({a.id: b.value for a, b in zip(t.elts, v.elts)})
                    elif isinstance(t, ast.Name) and isinstance(v, ast.Constant):
                        d[t.id] = v.value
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


def front():
    """The front of the house, the way of the ball (seconds, x, y) and the moments in which it passes the rooms."""
    j = json.load(open(f'{src}/house.json'))
    a = load(f'{src}/house.png')
    a[a[..., 3] < 2] = 0
    size = write('house', [webp(im8(a), 86, 92), webp(im8(load(f'{src}/ball.png')), 88, 90) if os.path.exists(f'{src}/ball.png') else b''])
    P, R = j['path'], j['rooms']
    mid = [(r[0] + r[2]) / 2 for r in R]
    top = P[j['gate'] + 1][2]
    def when(i, lo, hi):                                     # the ball under (or over) the middle of room i, between two heights
        return next(t for (t, x, y), (_, x1, _) in zip(P[j['gate'] + 2:], P[j['gate'] + 3:]) if lo < y < hi and (x - mid[i]) * (x1 - mid[i]) <= 0)
    a1, a2 = R[0][1], R[2][1]                                # the upper edges of the two storeys
    wake = [when(0, a1 + .1, a2), when(1, 0, a1 + .02), when(2, a2 + .1, 2), when(3, a2 + .1, 2)]
    # sooner than the middle, so that the light goes on as the ball comes
    return dict(aspect=j['aspect'], r=j['r'] * 1.25, gate=j['gate'], path=P, rooms=R, wake=[round(w - .18, 2) for w in wake]), size


def one(n):
    m = meta[n]
    sf = f'{src}/{n}_still.png'
    if not os.path.exists(sf):
        sf = f'{src}/{n}_00.png'
    still = load(sf)[..., :3]
    H, W = still.shape[:2]
    sh = round(SW * H / W)
    small = lambda a: np.array(im8(a).resize((SW, sh), Image.LANCZOS)).astype(float)
    s0 = small(still)
    blobs, boxes, miss = [webp(im8(still), 84)], [None], 0
    sb, sx = [webp(im8(s0), 80)], [None]
    l, t, _, _ = m['box']
    for i in range(1, m['N']):
        f, k = f'{src}/{n}_{i:02d}.png', None
        if not os.path.exists(f):
            miss += 1
        else:
            p = load(f)[..., :3]
            h, w = p.shape[:2]
            x0, y0 = min(W - w, round(l * W)), min(H - h, round(t * H))
            # the cut may be a pixel off: take the place where it fits the still best
            if w < W:
                best = min(((np.abs(p[:6, 8:-8] - still[y:y + 6, x + 8:x + w - 8]).mean() + np.abs(p[8:-8, :6] - still[y + 8:y + h - 8, x:x + 6]).mean(), x, y) for x in range(max(0, x0 - 2), min(W - w, x0 + 2) + 1) for y in range(max(0, y0 - 2), min(H - h, y0 + 2) + 1)))
                x0, y0 = best[1:]
            s = still[y0:y0 + h, x0:x0 + w]
            d = uniform_filter(np.abs(p - s).max(-1), 5)   # single noisy points do not count
            on = np.zeros((h, w), bool)
            on[(9 if y0 else 0):(h - 9 if y0 + h < H else h), (9 if x0 else 0):(w - 9 if x0 + w < W else w)] = True
            k, core = (d > 7) & on, (d > 10) & on
            spots, c = label(maximum_filter(core, 5))      # nor do small lonely spots: only noise of the render
            core &= (np.bincount(spots[core], minlength=c + 1) > 200)[spots]
            spots, c = label(k)
            keep = np.zeros(c + 1, bool)
            keep[spots[core]] = True
            keep[0] = False
            k = keep[spots]
        if k is None or not k.any():
            for b, x in ((blobs, boxes), (sb, sx)):
                x.append(None)
                b.append(webp(Image.new('RGB', (1, 1)), 50))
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
        full = still.copy()
        full[y0:y0 + h, x0:x0 + w] = mix
        q, a, b = SW / W, small(full), boxes[-1]
        u0, v0, u1, v1 = max(0, int(b[0] * q) - 2), max(0, int(b[1] * q) - 2), min(SW, int((b[0] + b[2]) * q) + 3), min(sh, int((b[1] + b[3]) * q) + 3)
        sb.append(webp(im8(a[v0:v1, u0:u1]), QS))
        sx.append([u0, v0, u1 - u0, v1 - v0])
    info = dict(n=m['N'], nc=m['NC'], fps=m['FPS'], at=4)
    return n, (write(n, blobs), write('s_' + n, sb), miss), {n: dict(w=W, h=H, **info, box=boxes), 's_' + n: dict(w=SW, h=sh, **info, box=sx)}


if __name__ == '__main__':
    read(here + '/rooms.py')
    st, size = front()
    json.dump(st, open(dst + '/house.json', 'w'))
    print('house', size // 1000, 'KB', 'wake', st['wake'])
    with cf.ProcessPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
        res = list(ex.map(one, NAMES))
    json.dump({k: v for _, _, i in res for k, v in i.items()}, open(dst + '/clips.json', 'w'))
    for n, r, _ in res:
        print(n, r[0] // 1000, 'KB, small', r[1] // 1000, 'KB', f'({r[2]} frames missing)' if r[2] else '')
