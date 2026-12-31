"""Rendered pictures -> img/*.webp.
Rooms: colour grading (and the gold sky). Lanterns: one picture with all four dark plus a layer of light for each:
screen(dark, layer) is exactly the picture with that lantern lit. Dragon: its own picture with a transparent background."""
import bpy, sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import grade, sky, finish

F, OUT = sys.argv[1], sys.argv[2]
what = sys.argv[3].split(',') if len(sys.argv) > 3 else ['cover', 'dragon', 'garden', 'door', 'table', 'parade', 'feast', 'lanterns']
os.makedirs(OUT, exist_ok=True)
FACE = (.8, .46, .115)            # in parts of the whole picture
LID = (.66, .92, .34, .56)         # CROP in render_all.sh
HZ = {'cover': .632, 'parade': .612}
QUALITY = int(os.environ.get('Q', '84'))


def u8(a):
    return np.clip(a * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape) + .5, 0, 255).astype(np.uint8)


def save(a, name, q=QUALITY):
    Image.fromarray(u8(a)).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)


def load_exr(p):
    im = bpy.data.images.load(p)
    w, h = im.size
    b = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(b)
    b = b.reshape(h, w, im.channels)[::-1, :, :3].copy()
    bpy.data.images.remove(im)
    return b


def view(lin, exposure=.2):
    """The same view transform as in the render."""
    s = bpy.context.scene
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = exposure
    i = s.render.image_settings
    i.file_format, i.color_mode, i.color_depth = 'PNG', 'RGB', '16'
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


def lanterns():
    base = load_exr(F + '/L/base.exr')
    b0 = grade(view(base))
    save(b0, 'lan', 86)
    boxes = {}
    full = base.copy()
    for k in ('l1', 'l2', 'l3', 'l4'):
        p = f'{F}/L/{k}.exr'
        if not os.path.exists(p):
            continue
        L = np.maximum(load_exr(p), 0)
        full += L
        f1 = grade(view(base + L))
        s = np.clip(1 - (1 - f1) / np.maximum(1 - b0, 1e-3), 0, 1)
        s = np.clip((s - .01) / .99, 0, 1)
        m = s.max(2) > .03
        ys, xs = np.where(m)
        x0, x1, y0, y1 = max(xs.min() - 24, 0), min(xs.max() + 24, s.shape[1]), max(ys.min() - 24, 0), min(ys.max() + 24, s.shape[0])
        c = s[y0:y1, x0:x1]
        h, w, _ = c.shape
        ed = lambda n, a, b: np.minimum(1 if a else np.minimum(1, np.arange(n) / 24), 1 if b else np.minimum(1, (n - 1 - np.arange(n)) / 24)) * np.ones(n)
        save(c * (ed(h, y0 == 0, y1 == s.shape[0])[:, None] * ed(w, x0 == 0, x1 == s.shape[1])[None])[..., None], k, 80)
        boxes[k] = [int(x0), int(y0), int(w), int(h)]
    save(grade(view(full)), '_lit', 86)
    json.dump({'size': [base.shape[1], base.shape[0]], **boxes}, open(OUT + '/layers.json', 'w'))
    print(boxes)


for n in what:
    if n == 'lanterns':
        lanterns()
    elif n == 'dragon':              # keeps its transparent background
        b = np.asarray(Image.open(f'{F}/dragon.png'), np.float32) / 255
        c = np.concatenate([grade(b[..., :3]), b[..., 3:]], 2)
        ys, xs = np.where(c[..., 3] > .01)
        x0, x1, y0, y1 = max(xs.min() - 8, 0), min(xs.max() + 8, c.shape[1]), max(ys.min() - 8, 0), min(ys.max() + 8, c.shape[0])
        Image.fromarray(u8(c[y0:y1, x0:x1]), 'RGBA').save(OUT + '/dragon.webp', quality=QUALITY, method=6, alpha_quality=88)
        # the face (middle x, y, radius) and the picture with closed eyes, in parts of the cut-out
        W, H, w, h = c.shape[1], c.shape[0], x1 - x0, y1 - y0
        fx, fy, fr = FACE
        q = Image.open(f'{F}/lid.png')
        l = np.asarray(q.convert('RGBA'), np.float32) / 255
        Image.fromarray(u8(np.concatenate([grade(l[..., :3]), l[..., 3:]], 2)), 'RGBA').save(OUT + '/lid.webp', quality=QUALITY, method=6, alpha_quality=88)
        json.dump({'size': [W, H], 'box': [int(x0), int(y0), int(w), int(h)], 'face': [round((fx * W - x0) / w, 4), round((fy * H - y0) / h, 4), round(fr * W / w, 4)],
                   'lid': [round((LID[0] * W - x0) / w, 4), round((LID[2] * H - y0) / h, 4), round(q.width / w, 4), round(q.height / h, 4)]}, open(OUT + '/dragon.json', 'w'))
    else:
        save(finish(f'{F}/{n}.png', HZ.get(n)), n)
