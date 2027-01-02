"""Turns the raw renders of shots.py into the files of the page: python pack.py SHOT...   -> render/out/SHOT/*.webp + meta.json
bw ba fw fa = room / people in dusk / warm light; geo = nearness of room (R) and people (G), window on the street (B);
mb mf = regions 4 5 6 of the room, 1 2 3 of the people; loop_xx = the people in motion, cut to the part that changes."""
import glob, json, os, sys
import numpy as np
import bpy
from PIL import Image
from scipy import ndimage as ND
from flat_params import S

RAW = os.environ.get('MUM_OUT', S + '/out/raw'); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out'


def exr(p): im = bpy.data.images.load(p); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
def png(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255
def small(a, wh=(800, 500)): return np.stack([np.asarray(Image.fromarray(a[..., k].astype(np.float32)).resize(wh, Image.BOX)) for k in range(a.shape[2])], -1) if a.ndim == 3 else np.asarray(Image.fromarray(a.astype(np.float32)).resize(wh, Image.BOX))
def save(a, p, q=86, **k): a = np.clip(a * 255 + .5, 0, 255).astype(np.uint8); Image.fromarray(a).save(p, 'WEBP', quality=q, method=6, **k); return os.path.getsize(p)


LUM = np.array([.30, .56, .14], np.float32)
def sat(c, k): g = (c @ LUM)[..., None]; return np.clip(g + (c - g) * k, 0, 1)
def dusk(a):
    """the sleeping picture: less colour, a soft mauve over it, never cold and never black"""
    c = sat(a[..., :3], .70) ** .80 * np.array([.98, .875, .905], np.float32); c = c + np.array([.055, .038, .058], np.float32) * (1 - c); return np.concatenate([np.clip(c, 0, 1), a[..., 3:]], -1)
def warm(a):
    """light and full: the shadows are lifted a little, the lights keep their contrast"""
    c = sat(a[..., :3], 1.06) ** .82; c = c + .10 * (c * c * (3 - 2 * c) - c); return np.concatenate([np.clip(c, 0, 1), a[..., 3:]], -1)


def heal(a, tell=''):
    """small pure black squares, where two boards of the window frame lie in one plane, take the colour of the wood around them"""
    c = a[..., :3].copy(); lab, k = ND.label(c.max(-1) < .03); bad = np.zeros(lab.shape, bool); n = 0
    for i, b in enumerate(ND.find_objects(lab), 1):
        h, w = b[0].stop - b[0].start, b[1].stop - b[1].start
        if 6 <= h <= 60 and 6 <= w <= 60 and .6 < h / w < 1.7 and (lab[b] == i).mean() > .86: bad[max(0, b[0].start - 3):b[0].stop + 3, max(0, b[1].start - 3):b[1].stop + 3] = True; n += 1
    if n:
        ok = (~bad).astype(np.float32); f = np.zeros_like(c); got = np.zeros(ok.shape, bool)
        for s in (1.5, 3, 6, 12):
            wt = ND.gaussian_filter(ok, s); v = np.stack([ND.gaussian_filter(c[..., j] * ok, s) for j in range(3)], -1) / np.maximum(wt, 1e-6)[..., None]; new = bad & ~got & (wt > .02); f[new] = v[new]; got |= new
        f = np.stack([ND.gaussian_filter(np.where(bad, f[..., j], c[..., j]), 1.6) for j in range(3)], -1); c[bad] = f[bad]
    print(tell, n, 'black squares healed'); return np.concatenate([c, a[..., 3:]], -1)


def pack(n):
    d, o = f'{RAW}/{n}', f'{OUT}/{n}'; os.makedirs(o, exist_ok=True); [os.remove(f) for f in glob.glob(o + '/*')]; sz = 0; cover = n == 'cover'
    BA, FA = heal(png(d + '/bg_alive.png'), n), png(d + '/fg_alive.png'); H, W = BA.shape[:2]; sz += save(warm(BA)[..., :3], o + '/ba.webp') + save(warm(FA), o + '/fa.webp', alpha_quality=96)
    if not cover: sz += save(dusk(heal(png(d + '/bg_waiting.png'), n))[..., :3], o + '/bw.webp', 82) + save(dusk(png(d + '/fg_waiting.png')), o + '/fw.webp', 82, alpha_quality=96)
    zb, zf = exr(d + '/bg_depth.exr'), exr(d + '/fg_depth.exr'); near = lambda z: np.where(z[..., 3] > .02, z[..., 3] / np.maximum(z[..., 0], 1e-3), 0); nb, nf = near(zb), near(zf); al = zf[..., 3] > .6; top = np.percentile(nf[al], 99.5); nb /= top; nf /= top
    ix = ND.distance_transform_edt(~al, return_distances=False, return_indices=True); ff = nf[ix[0], ix[1]]; bl = ND.gaussian_filter(ff, 9); ff = np.where(al, ff, bl); out = exr(d + '/out.exr')[..., 0]
    # the street is brought nearer to the window, and every near edge reaches a little over the far thing behind it: soft steps, no torn edges
    wall = np.median(nb[(out < .5) & (nb > 0)]); nb = np.maximum(nb, wall * .74); u = nb.shape[1] / 800; nb = ND.gaussian_filter(ND.maximum_filter(nb, int(5 * u) | 1), 1.6 * u)
    i1, i2 = exr(d + '/fg_id1.exr')[..., :3], exr(d + '/bg_id2.exr')[..., :3]; G = np.stack([nb, ff, out], -1).clip(0, 1); sz += save(small(G), o + '/geo.webp', 100, lossless=True); sz += save(small(i2).clip(0, 1), o + '/mb.webp', 92) + save(small(i1).clip(0, 1), o + '/mf.webp', 92)
    who = i1[..., 0] > .5 if (i1[..., 0] > .5).sum() > 500 else al; d0 = float(np.median(nf[who & al])); m = dict(pic=[W, H], d0=round(d0, 4), far=round(float(np.percentile(nb, 30)), 4), top=round(float(top), 4), centres={})
    h, w = al.shape; yy, xx = np.mgrid[0:h, 0:w]
    for k in range(6):
        q = (i1 if k < 3 else i2)[..., k % 3] > .5
        if q.sum() > 200: m['centres'][k + 1] = [round(float(xx[q].mean() / w), 4), round(float(yy[q].mean() / h), 4)]
    if (out > .5).sum() > 500: q = out > .5; x = np.flatnonzero(q.sum(0) > 4); y = np.flatnonzero(q.sum(1) > 4); m['window'] = [round(float(v), 4) for v in (x[0] / w, y[0] / h, x[-1] / w, y[-1] / h)]
    L = sorted(glob.glob(d + '/loop_*.png'))
    if L:
        F = [png(f) for f in L]; df = np.zeros((H, W), bool)
        for f in F: df |= (np.abs(f * f[..., 3:] - FA * FA[..., 3:]).max(-1) > .10)
        df = ND.binary_opening(df, iterations=1); x = np.flatnonzero(df.sum(0) > 1); y = np.flatnonzero(df.sum(1) > 1); pad = 14; x0, x1, y0, y1 = max(0, x[0] - pad) // 2 * 2, min(W, (x[-1] + pad) // 2 * 2), max(0, y[0] - pad) // 2 * 2, min(H, (y[-1] + pad) // 2 * 2); m['box'] = [float(v) for v in (x0 / W, y0 / H, (x1 - x0) / W, (y1 - y0) / H)]
        for i, f in enumerate(F): sz += save(warm(f)[y0:y1, x0:x1], f'{o}/loop_{i:02d}.webp', 82, alpha_quality=94)
    if os.path.exists(d + '/points.json'): m['points'] = json.load(open(d + '/points.json'))
    json.dump(m, open(o + '/meta.json', 'w'), indent=1); print(n, f'{sz / 1e6:.2f} MB', {k: v for k, v in m.items() if k != 'points'}, flush=True)


for n in sys.argv[1:]: pack(n)
