"""python3 small.py — the round thumbs of the progress row (cut from the instant photographs) and the green paper of the board"""
import numpy as np; from PIL import Image, ImageFilter, ImageDraw
P = __file__.rsplit('/', 1)[0] + '/../src/pictures/' if '/' in __file__ else '../src/pictures/'; n = 168; Z = Image.new('RGB', (5 * n, n))
for i, (f, x, y, s) in enumerate((('carnations', 70, 60, 450), ('sunflowers', 60, 40, 500), ('daisies', 70, 60, 560), ('tulips', 95, 55, 520), ('roses', 85, 95, 520))):
    c = Image.open(P + 'card_%s.webp' % f).convert('RGBA'); b = Image.new('RGBA', c.size, {'carnations': (138, 190, 194, 255), 'sunflowers': (142, 178, 219, 255), 'daisies': (172, 192, 140, 255)}.get(f, (236, 231, 224, 255))); b.alpha_composite(c); Z.paste(b.crop((x, y, x + s, y + s)).convert('RGB').resize((n, n), Image.LANCZOS), (i * n, 0))
Z.save(P + 'thumbs.webp', quality=84, method=6)
R = np.random.default_rng(3); m, d = 288, 12; wrap = lambda a, s: np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(m)[:, None] ** 2 + np.fft.fftfreq(m)[None] ** 2)))); norm = lambda a: (a - a.mean()) / a.std()
g = np.array([166, 187, 132.])[None, None] + (norm(wrap(R.normal(size=(m, m)), 1.1)) * 2.6 + norm(wrap(R.normal(size=(m, m)), 9)) * 2.2)[..., None]; yy, xx = np.mgrid[:m, :m]
for o in (0, d / 2): r = np.hypot((xx + o) % d - d / 2, (yy + o) % d - d / 2); g += (np.clip(2.5 - r, 0, 1) * 13 - np.clip(1 - abs(r - 3.2), 0, 1) * 5)[..., None]
Image.fromarray(np.clip(g, 0, 255).astype('uint8')).save(P + 'paper.webp', quality=78, method=6)
