"""Panels (PNG) -> web pictures (WebP) in art/.  Usage: python3 prepare_art.py <folder with panels>"""
import sys, pathlib
from PIL import Image, ImageFilter, ImageEnhance
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).parent / 'art'; out.mkdir(exist_ok=True)
BIG = 'hurray anew decide kangaroo fly walls invisible waterfall elastic shrink liquid sink planets aliens past dinosaur plans start best party pour'.split()
SMALL = 'r_mum r_book r_swim r_tidy r_sport r_kind r_bed r_words p_make p_keep p_break'.split()
def load(n):
    for f in (f'{n}2.png', f'{n}.png'):
        if (src / f).exists(): return Image.open(src / f).convert('RGB')
def cover(im, w, h):
    k = max(w / im.width, h / im.height); a, b = w / k, h / k; x, y = (im.width - a) / 2, (im.height - b) / 2
    return im.resize((w, h), Image.LANCZOS, box=(max(0, x), max(0, y), min(im.width, x + a), min(im.height, y + b)))
for n in BIG:
    im = load(n)
    if im: cover(im, 1888, 1062).save(out / f'{n}.webp', quality=88, method=6)
for n in SMALL:
    im = load(n)
    if im: # little panels of one sheet: gently enlarged and sharpened
        s = im.width < 600; p = cover(im, *((640, 480) if s else (928, 696))); (p.filter(ImageFilter.UnsharpMask(1.6, 70, 2)) if s else p).save(out / f'{n}.webp', quality=90, method=6)
# quiet backgrounds for the games: enlarged, softened corners of the same paintings
for n, s, box in (('bg_dawn', 'anew', (0, 90, 860, 574)), ('bg_day', 'kangaroo', (0, 330, 700, 724)), ('bg_dusk', 'fly', (0, 560, 740, 976)), ('bg_warm', 'decide', (0, 60, 700, 454))):
    im = load(s)
    if im: im.resize((1280, 720), Image.LANCZOS, box=box).filter(ImageFilter.GaussianBlur(3.2)).save(out / f'{n}.webp', quality=88, method=6)
for f in sorted(out.glob('*.webp')): print(f.name, f.stat().st_size // 1024, 'KB')
