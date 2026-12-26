"""Flat pictures of the snow globe: the empty globe and see-through pieces that lie over it (what hangs on a tree lies over that tree).   python flatglobe.py <folder with flat-*.png> <assets>"""
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]; rd = lambda n: Image.open(f'{src}/flat-{n}.png').convert('RGB'); rd('globe').save(f'{out}/flat-globe.webp', quality=56, method=6); b = np.array(rd('globe0')).astype(int)
for n in ('wide10', 'clock10'): rd(n).save(f'{out}/flat-{n}.webp', quality=58, method=6)
for f in sorted(glob.glob(f'{src}/flat-g[tkfwmu]*.png')):
    n = os.path.basename(f)[5:-4]; q = np.array(Image.open(f).convert('RGB')); base = np.array(rd(n[:3])).astype(int) if n[:2] == 'gt' and len(n) == 4 else b; d = np.abs(q - base).max(2).astype(float); d[:, :260] = d[:, 1240:] = d[800:] = 0; hard = Image.fromarray(((d > 16)*255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)); a = np.array(hard); q[np.array(hard.filter(ImageFilter.MaxFilter(3))) == 0] = 0
    im = Image.fromarray(q); im.putalpha(hard); im.save(f'{out}/flat-{n}.webp', quality=58, alpha_quality=60, method=6)
print(sum(os.path.getsize(p) for p in glob.glob(f'{out}/flat-g[ltkfwmu]*')) + sum(os.path.getsize(f'{out}/flat-{n}.webp') for n in ('wide10', 'clock10')))
