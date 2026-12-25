"""Gives flat pictures taken with the first, paler curve of tone() the colours of the curve that src/shaders.js has now. Once per picture; new pictures from the page do not need it.
  python lift.py <picture.webp> [...]"""
import sys, numpy as np
from PIL import Image
W = np.array([.2126, .7152, .0722]); lum = lambda c: (c @ W)[..., None]; sat = lambda c, k: np.clip(lum(c) + k*(c - lum(c)), 0, 1)
for f in sys.argv[1:]:
    im = Image.open(f); al = im.getchannel('A') if im.mode == 'RGBA' else None; c = np.asarray(im.convert('RGB')).astype(float)/255
    c = sat(c, 1/1.12); c = (1 - (1 - c)**(1/(1.12 if 'feast' in f else 1.5)))**(1/.82)                    # back to the light before the curve
    c = 1 - (1 - c)**1.32; c = c + .35*(c*c*(3 - 2*c) - c); q = (sat(c, 1.24)*255 + .5).astype('u1')
    if al: q[np.asarray(al) == 0] = 0
    o = Image.fromarray(q)
    if al: o.putalpha(al)
    o.save(f, quality=74, method=6)
