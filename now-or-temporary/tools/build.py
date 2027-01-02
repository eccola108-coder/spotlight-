"""Puts everything into one file: python tools/build.py RENDERS OUT.html [--draft DIR]
RENDERS holds the full-size PNGs of render/go.py and render/clock.py."""
import sys, os, io, base64, re
from PIL import Image
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src, out = sys.argv[1], sys.argv[2]
draft = sys.argv[sys.argv.index('--draft') + 1] if '--draft' in sys.argv else None
rd = lambda p: open(os.path.join(H, 'src', p), encoding='utf-8').read()
os.makedirs(os.path.join(H, 'pictures'), exist_ok=True)
def pic(name, q=80, size=None):
    p = os.path.join(src, name + '.png')
    if not os.path.exists(p):
        p = os.path.join(draft, name + '.png')
    w = os.path.join(H, 'pictures', name + '.webp')
    if draft or '--fresh' in sys.argv or not os.path.exists(w) or os.path.getmtime(w) < os.path.getmtime(p):
        im = Image.open(p)
        if size and im.width > size: im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
        im.save(w, 'WEBP', quality=q, method=6 if not draft else 2)
    return 'data:image/webp;base64,' + base64.b64encode(open(w, 'rb').read()).decode()
font = ''
for s, r in (('latin', 'U+0000-00FF,U+2013-2014,U+2018-201A,U+201C-201E,U+2026'), ('cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+2116')):
    b = base64.b64encode(open(os.path.join(H, 'src', f'onest-{s}.woff2'), 'rb').read()).decode()
    font += f"@font-face{{font-family:Onest;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{r}}}"
h = rd('index.html').replace('/*FONT*/', font).replace('/*CSS*/', rd('style.css')).replace('/*JS*/', rd('app.js')).replace('/*CLOCK*/', pic('clock-bg', 82))
names = [f'gear-{i}' for i in range(5)] + ['office-%d' % k for k in range(7)] + ['nursery-0', 'nursery-0b'] + ['nursery-%d' % k for k in range(1, 7)] + [f'{r}-{k}' for r in ('french', 'spanish', 'rain') for k in range(7)]
h = h.replace('<!--PICTURES-->', '\n'.join(f"<script>PIC('{n}','{pic(n, 90 if n[:4] == 'gear' else 78, 460 if n[:4] == 'gear' else None)}')</script>" for n in names))
open(out, 'w', encoding='utf-8').write(h)
print(out, round(len(h) / 1e6, 2), 'MB')
