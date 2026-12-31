"""Rendered pictures -> img/*.webp. The house becomes one dark picture plus a layer of light per window:
screen(dark, layer) is exactly the picture with that window lit."""
import bpy, sys, os, json
import numpy as np
from PIL import Image

F, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


TINT = np.array([float(x) for x in os.environ.get('TINT', '1,1,1').split(',')], np.float32)


def grade(a, sat=1.06, con=.1):
    """A gentle S-curve and a little more colour; a in 0..1."""
    a = a + con * (a - .5) * 4 * a * (1 - a) * .9
    g = a @ np.array([.2126, .7152, .0722])
    return np.clip(g[..., None] + (a - g[..., None]) * sat, 0, 1)


def load_exr(p):
    im = bpy.data.images.load(p)
    w, h = im.size
    b = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(b)
    b = b.reshape(h, w, im.channels)[::-1, :, :3].copy()
    bpy.data.images.remove(im)
    return b


def view(lin, exposure=.35):
    """The same view transform as in the render."""
    s = bpy.context.scene
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.render.image_settings.color_depth = '16'
    h, w, _ = lin.shape
    im = bpy.data.images.new('t', w, h, float_buffer=True)
    b = np.ones((h, w, 4), np.float32)
    b[..., :3] = lin[::-1]
    im.pixels.foreach_set(b.ravel())
    p = os.path.join(F, '_t.png')
    im.save_render(p, scene=s)
    bpy.data.images.remove(im)
    im = bpy.data.images.load(p)
    im.colorspace_settings.name = 'Non-Color'
    b = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(b)
    a = b.reshape(h, w, im.channels)[::-1, :, :3].copy()
    bpy.data.images.remove(im)
    return a


def save(a, name, q=84):
    a = np.clip(a * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape) + .5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)


rooms = sys.argv[3].split(',') if len(sys.argv) > 3 else ['porch', 'hall', 'dining', 'living', 'desk']
for n in rooms:
    p = os.path.join(F, n + '.png')
    if os.path.exists(p):
        save(grade(np.asarray(Image.open(p).convert('RGB'), np.float32) / 255), n)
if os.path.exists(F + '/base.exr'):
    base = load_exr(F + '/base.exr')
    b0 = grade(view(base))
    save(b0, 'base', 86)
    boxes = {}
    for k in ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'gar']:
        if not os.path.exists(f'{F}/{k}.exr'):
            continue
        L = np.maximum(load_exr(f'{F}/{k}.exr'), 0)
        if k != 'gar':
            L = L * TINT      # light is linear: this equals another lamp colour
        f1 = grade(view(base + L))
        s = np.clip(1 - (1 - f1) / np.maximum(1 - b0, 1e-3), 0, 1)
        s = np.clip((s - .006) / .994, 0, 1)
        m = s.max(2) > .02
        ys, xs = np.where(m)
        x0, x1, y0, y1 = max(xs.min() - 24, 0), min(xs.max() + 24, s.shape[1]), max(ys.min() - 24, 0), min(ys.max() + 24, s.shape[0])
        c = s[y0:y1, x0:x1]
        h, w, _ = c.shape
        fy = np.minimum(1, np.minimum(np.arange(h), h - 1 - np.arange(h)) / 24)
        fx = np.minimum(1, np.minimum(np.arange(w), w - 1 - np.arange(w)) / 24)
        fx[-1 if x1 == s.shape[1] else 0] = fx[-1 if x1 == s.shape[1] else 0]
        save(c * (fy[:, None] * fx[None])[..., None], k, 82)
        boxes[k] = [int(x0), int(y0), int(w), int(h)]
    json.dump(boxes, open(OUT + '/layers.json', 'w'))
    print(boxes)
