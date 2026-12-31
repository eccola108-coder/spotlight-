"""The tone mapping turns the flames in the dining room salmon pink; this gives them their orange and gold back.
python flames.py <dining.png>   (changes the file; only for the 2000x1400 render)"""
import sys
import numpy as np
from PIL import Image

p = sys.argv[1]
A = np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
x0, y0, x1, y1 = 1200, 430, 1480, 612
r = A[y0:y1, x0:x1].copy()
R, G, B = r[..., 0], r[..., 1], r[..., 2]
yy, xx = np.mgrid[y0:y1, x0:x1]
edge = 522 + np.maximum(xx - 1325, 0) * .7          # the table edge: below it there are plates, not fire
m = (np.clip((R - .86) / .05, 0, 1) * np.clip((R - B - .36) / .08, 0, 1) * (yy < edge))[..., None]
t = np.clip((G - .46) / .26, 0, 1)[..., None]
A[y0:y1, x0:x1] = r * (1 - m) + (np.array([.965, .50, .12]) * (1 - t) + np.array([1, .80, .34]) * t) * m
Image.fromarray((A * 255 + .5).astype('uint8')).save(p)
