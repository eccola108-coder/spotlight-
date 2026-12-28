"""Cuts the flowers out of the photograph of the shelf: colour that is not wall colour, five separate plants."""
import numpy as np, os
from PIL import Image, ImageFilter
from scipy import ndimage as nd
here = os.path.dirname(os.path.abspath(__file__)); K = 2                       # everything is made at twice the size of the photograph
def lab(a):
    a = a / 255.; a = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92); M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]); x = a @ M.T / np.array([.9505, 1, 1.089]); f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def shelf():
    i = Image.open(here + '/shelf.webp').convert('RGB'); return np.asarray(i.resize((i.width * K, i.height * K), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 45, 2))).astype(float)
CELL = [(0, 412), (376, 848), (806, 1244), (1238, 1674), (1646, 2100)]; SEED = [(230, 340), (570, 200), (1020, 340), (1390, 270), (1850, 320)]; NECK = 466
def plants():
    p = shelf(); L = lab(p); a, b = nd.gaussian_filter(L[..., 1], 1.1), nd.gaussian_filter(L[..., 2], 1.1); l = L[..., 0]; H = p.shape[0]; kept = {}
    def key(edge):                                                              # pale pink petals need a lower edge than the rest
        m = np.clip(np.maximum.reduce([(a - edge) / 5, ((-1.2 if edge == 11 else -3.0) - a) / 4, (b - 37) / 9, ((68 if edge == 11 else 34) - l) / 8]), 0, 1); hard = m > .5
        hard[:134 * K, :136 * K] = 0; hard[:108 * K, :215 * K] = 0              # the leaves in the corner of the photograph
        q, n = nd.label(hard); return m, hard, q, nd.sum(hard, q, range(n + 1))
    out = []
    for i, ((x0, x1), (sx, sy), edge, hole_, shut) in enumerate(zip(CELL, SEED, (9.5, 11.5, 11, 11.5, 9), (260, 90, 7, 60, 260), (4, 2, 2, 2, 5))):
        m, hard, q, size = kept.setdefault(edge, None) or key(edge); kept[edge] = (m, hard, q, size); one = q == q[sy * K, sx * K]; near = np.zeros_like(one); near[:NECK * K, x0 * K:x1 * K] = 1
        one |= np.isin(q, [v for v in np.unique(q[near & hard]) if size[v] > (90 if i == 2 else 30) * K * K and nd.sum(near, q, v) > .98 * size[v]])
        if i == 2:                                                              # the three palest daisies are filled as ovals; loose crumbs between the stems go
            yy, xx = np.mgrid[:H, :one.shape[1]] / K
            for cx, cy, rx, ry in ((1018, 342, 57, 45.5), (972, 227, 54, 42), (1147, 150, 47, 37)): one |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1
            c, n = nd.label(one); cs = nd.sum(one, c, range(n + 1)); one &= cs[c] > 700 * K * K
        one = nd.binary_closing(np.pad(one, 20), iterations=shut)[20:-20, 20:-20]; h, n = nd.label(~one); hs = nd.sum(~one, h, range(n + 1)); one |= (hs[h] < hole_ * K * K) & (h > 0) & (np.arange(H) < NECK * K)[:, None]; out.append(one)
    m, hard, q, size = kept[11.5]; return p, m, hard, q, size, out
if __name__ == '__main__':
    p, m, hard, _, _, out = plants(); v = np.full_like(p, 0) + np.array([168, 188, 136.]); v = np.where(np.any(out, 0)[..., None], p, v); Image.fromarray(v.astype('uint8')).resize((2100, 749)).save(os.sys.argv[1]); print([int(o.sum() / K / K) for o in out])
