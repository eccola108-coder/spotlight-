"""Makes the flat pictures brighter with the same curve as tone() in src/shaders.js, once, for pictures taken before that curve was there.
  (the kitchen is bright by itself: its light is lowered in src/feast3d.js, so its pictures get less)
  python lift.py <picture.webp> [...]"""
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    im = Image.open(f); al = im.getchannel('A') if im.mode == 'RGBA' else None; c = np.asarray(im.convert('RGB')).astype(float)/255
    c = 1 - (1 - c**.82)**(1.12 if 'feast' in f else 1.5); l = (c @ [.2126, .7152, .0722])[..., None]; q = (np.clip(l + 1.12*(c - l), 0, 1)*255 + .5).astype('u1')
    if al: q[np.asarray(al) == 0] = 0
    o = Image.fromarray(q)
    if al: o.putalpha(al)
    o.save(f, quality=78, method=6)
