"""Flat pictures that differ only a little: the base picture stays whole, the others become see-through patches over it.
  python patch.py <folder with flat-*.png> <assets> <base> <name> [name ...] [x,y,w,h ...]     with rectangles only what is inside them changes"""
import sys, numpy as np
from PIL import Image, ImageFilter
src, out, base, *names = sys.argv[1:]; R = [tuple(map(int, n.split(','))) for n in names if ',' in n]; names = [n for n in names if ',' not in n]; B = Image.open(f'{src}/flat-{base}.png').convert('RGB'); B.save(f'{out}/flat-{base}.webp', quality=74, method=6); b = np.array(B).astype(int)
def inside(s):
    m = np.ones(s, 'u1') if not R else np.zeros(s, 'u1')
    for x, y, w, h in R: m[y:y+h, x:x+w] = 1
    return m
for n in names:
    im = Image.open(f'{src}/flat-{n}.png').convert('RGB'); q = np.array(im); d = Image.fromarray(((np.abs(q - b).max(2) > 14)*255).astype('u1')*inside(b.shape[:2])).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(4)); a = np.array(d); q[a == 0] = 0
    im = Image.fromarray(q.astype('u1')); im.putalpha(d); im.save(f'{out}/flat-{n}.webp', quality=78, method=6); print(n, round((a > 0).mean(), 3))
