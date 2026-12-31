"""Colour of the finished pictures: a gentle S-curve, fuller colours, and the yellow-gold sky of the textbook page."""
import numpy as np
from PIL import Image

GOLD = [(0, '#f0ac2a'), (.35, '#fbc643'), (.7, '#ffdc70'), (.93, '#fff0b0'), (1, '#fff6cc')]


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def ramp(stops, t):
    p = [s[0] for s in stops]
    c = np.array([rgb(s[1]) for s in stops])
    return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)


def sky(w, h, hz):
    """Gold from the top to the horizon (hz = its height 0..1 from the top), with soft hills."""
    y = np.arange(h)[:, None] / h
    x = np.arange(w)[None] / w
    a = ramp(GOLD, np.clip(y / hz, 0, 1) * np.ones((1, w)))
    g = np.exp(-(((x - .62) / .3) ** 2 + ((y - hz * .8) / .32) ** 2))[..., None]      # glow behind the gate
    a = a + (rgb('#fff7d6') - a) * g * .55
    for i, (c, amp, k) in enumerate((('#fbd57c', .155, 1.0), ('#f3bb58', .105, 1.9), ('#e2a044', .06, 3.1))):
        top = hz - amp * (.62 + .3 * np.sin(x * 9 * k + i * 2.1) + .16 * np.sin(x * 21 * k + i) + .06 * np.sin(x * 47 * k))
        m = np.clip((y - top) * h / 2.5, 0, 1)[..., None]
        f = np.clip((y - top) / (amp * 1.1), 0, 1)[..., None]
        a = a * (1 - m) + (rgb(c) * (1 - f * .45) + rgb('#fff0b8') * f * .45) * m
    return a.astype(np.float32)


def grade(a, sat=1.2, con=.12, lift=0):
    a = a + con * (a - .5) * 4 * a * (1 - a) * .9
    a = a + lift * a * (1 - a)
    g = a @ np.array([.2126, .7152, .0722], np.float32)
    # lit silk turns salmon pink in the view transform: bring it back to a warm orange
    k = np.clip((a[..., 0] - a[..., 2]) * 1.7 - .35, 0, 1) * np.clip((g - .3) * 4, 0, 1)
    a = a * np.stack([np.ones_like(k), 1 + .06 * k, 1 - .55 * k], -1)
    g = a @ np.array([.2126, .7152, .0722], np.float32)
    return np.clip(g[..., None] + (a - g[..., None]) * sat, 0, 1)


def finish(path, hz=None, **k):
    im = Image.open(path)
    if im.mode == 'RGBA' and hz:
        b = np.asarray(im, np.float32) / 255
        a = b[..., 3:]
        h, w = a.shape[:2]
        return grade(b[..., :3], **k) * a + sky(w, h, hz) * (1 - a)
    return grade(np.asarray(im.convert('RGB'), np.float32) / 255, **k)


def save(a, path, **k):
    a = np.clip(a * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape) + .5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(path, **k)
