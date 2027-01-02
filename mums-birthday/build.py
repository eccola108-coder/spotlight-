#!/usr/bin/env python3
"""Makes Mums_Birthday.html (one file, works offline) from src/ and the pictures.

  python3 build.py                          pictures from render/out/ (paths as in src/scenes.json)
  python3 build.py --pics DIR               pictures from another folder
  python3 build.py --fallback DIR           where to look for a picture that is not there yet (placeholders)
  python3 build.py --scenes FILE --out FILE --quality 84 --max-width 1920

Needs Python with Pillow, and node with esbuild. esbuild is looked for in $DECK_TOOLS/node_modules; if it is not there
it is installed with npm into a temporary folder (never into the repository).
A missing 'waiting' picture is made from the 'alive' one (blue dusk); missing loops, masks and lights are left out.
"""
import argparse, base64, glob, io, json, os, subprocess, sys, tempfile
from PIL import Image, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--scenes', default=os.path.join(SRC, 'scenes.json'))
ap.add_argument('--pics', default=os.path.join(HERE, 'render', 'out'))
ap.add_argument('--fallback', default=os.environ.get('DECK_PLACEHOLDERS', ''))
ap.add_argument('--out', default=os.path.join(HERE, 'Mums_Birthday.html'))
ap.add_argument('--quality', type=int, default=84)
ap.add_argument('--max-width', type=int, default=1920)
ap.add_argument('--tools', default=os.environ.get('DECK_TOOLS', ''))
A = ap.parse_args()
read = lambda p: open(p, encoding='utf-8').read()
b64 = lambda b: base64.b64encode(b).decode()
notes = []

# ---------- script, style, fonts
def esbuild():
    dirs = [A.tools, '/tmp/claude-0/s/460846622705/scratchpad/work/deck', os.path.join(tempfile.gettempdir(), 'deck-esbuild')]
    for d in dirs:
        p = os.path.join(d, 'node_modules', '.bin', 'esbuild') if d else ''
        if p and os.path.exists(p): return p
    d = dirs[-1]; os.makedirs(d, exist_ok=True)
    subprocess.run(['npm', 'install', '--prefix', d, 'esbuild'], check=True, stdout=subprocess.DEVNULL)
    return os.path.join(d, 'node_modules', '.bin', 'esbuild')
def bundle(path, extra):
    r = subprocess.run([esbuild(), path, '--minify', '--target=safari15', '--charset=utf8', *extra], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr)
    return r.stdout
script = bundle(os.path.join(SRC, 'js', 'main.js'), ['--bundle', '--format=iife']).replace('</script', '<\\/script')
style = bundle(os.path.join(SRC, 'style.css'), [])
CYR = 'U+0400-04FF'
fonts = ''
for f in sorted(glob.glob(os.path.join(SRC, 'fonts', '*.woff2'))):
    fam, sub, w = os.path.basename(f)[:-6].split('-')
    rng = f'unicode-range:{CYR};' if sub == 'cyrillic' else ''
    fonts += f"@font-face{{font-family:{fam.capitalize()};font-weight:{w};font-display:block;{rng}src:url(data:font/woff2;base64,{b64(open(f,'rb').read())}) format('woff2')}}"

# ---------- pictures
def find(rel):
    if not rel: return None
    for root in (A.pics, A.fallback):
        if root and os.path.exists(os.path.join(root, rel)):
            if root == A.fallback: notes.append('placeholder: ' + rel)
            return os.path.join(root, rel)
    return None
def many(spec):
    if isinstance(spec, list): return [p for p in map(find, spec) if p]
    for root in (A.pics, A.fallback):
        got = sorted(glob.glob(os.path.join(root, spec))) if root else []
        if got:
            if root == A.fallback: notes.append('placeholder: ' + spec)
            return got
    return []
def webp(im, q=None, **k):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q or A.quality, method=5, **k); return b.getvalue()
def encode(path, scale=1.0):
    """bytes of a WebP; a WebP that already has the right size is taken as it is"""
    im = Image.open(path)
    if im.format == 'WEBP' and scale >= 1: return open(path, 'rb').read(), im.size
    im = im.convert('RGB')
    if scale < 1: im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    return webp(im), im.size
def dusk(im):
    g = im.convert('L').convert('RGB'); im = Image.blend(im.convert('RGB'), g, .42)
    r, gg, b = im.split(); return Image.merge('RGB', [c.point(lambda v, k=k, o=o: min(255, int(v * k + o))) for c, k, o in ((r, .52, 14), (gg, .52, 14), (b, .76, 32))])
def thumb(im):
    t = im.convert('RGB').resize((96, max(1, round(96 * im.height / im.width))), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3.2))
    t = ImageEnhance.Color(t).enhance(1.25)
    return 'data:image/webp;base64,' + b64(webp(t, 72))
blocks = []
def block(aid, data, mime='image/webp'):
    blocks.append((aid, f'<script type="text/plain" id="a:{aid}" data-mime="{mime}">{b64(data)}</script>')); return aid

out = []
for s in json.loads(read(A.scenes))['scenes']:
    sid = s['id']; ap_ = find(s.get('alive'))
    if not ap_:
        im = Image.linear_gradient('L').resize((1600, 1000)); im = Image.merge('RGB', [im.point(lambda v, a=a, b=b: int(a + (b - a) * v / 255)) for a, b in ((232, 176), (200, 128), (170, 110))])
        notes.append('no picture: ' + sid); alive, size, raw = webp(im), im.size, im
    else:
        raw = Image.open(ap_); k = min(1.0, A.max_width / raw.width); alive, size = encode(ap_, k)
    k = size[0] / raw.width; rw, rh = raw.size
    o = {'id': sid, 'pic': list(size), 'thumb': thumb(raw), 'alive': block(sid + '-alive', alive)}
    if sid != 'cover':
        wp = find(s.get('waiting'))
        if wp: data, _ = encode(wp, min(1.0, A.max_width / Image.open(wp).width)); wim = Image.open(wp)
        else: wim = dusk(raw); data = webp(wim.resize(size, Image.LANCZOS)); notes.append('dusk made by build.py: ' + sid)
        o['waiting'] = block(sid + '-waiting', data)
        o['dusk'] = thumb(wim)
    L = s.get('loop')
    if L:
        fr = many(L['frames'])
        if len(fr) > 1:
            box = [L[c] for c in 'xywh']
            if max(box) > 1: box = [box[0] / rw, box[1] / rh, box[2] / rw, box[3] / rh]
            fw = Image.open(fr[0]).width; want = min(1.0, box[2] * size[0] / fw)
            ids = [block(f'{sid}-loop{i:02d}', encode(p, want if want < .98 else 1)[0]) for i, p in enumerate(fr)]
            o['loop'] = dict(frames=ids, **dict(zip('xywh', [round(v, 6) for v in box])), fps=L.get('fps', 8), mode=L.get('mode', 'pingpong'), rounds=L.get('rounds', 4))
        else: notes.append('no loop: ' + sid)
    if s.get('mask'):
        mp = find(s['mask'])
        if mp:
            m = Image.open(mp); a = m.getchannel('A') if 'A' in m.getbands() and m.getchannel('A').getextrema()[0] < 250 else m.convert('L')
            if a.width > 1600: a = a.resize((1600, round(1600 * a.height / a.width)), Image.LANCZOS)
            z = Image.new('L', a.size, 0); o['mask'] = block(sid + '-mask', webp(Image.merge('RGBA', (z, z, z, a)), 60))
        else: notes.append('no mask: ' + sid)
    ls = []
    for i, l in enumerate(s.get('lights') or []):
        l = {'src': l} if isinstance(l, str) else l; p = find(l['src'])
        if p:
            im = Image.open(p).convert('RGB'); im = im.resize((800, round(800 * im.height / im.width)), Image.LANCZOS); ls.append({'src': block(f'{sid}-light{i}', webp(im, 80)), 'at': l.get('at', [.5, .4])})
    if ls: o['lights'] = ls
    for key in ('effects', 'focus', 'full'):
        if s.get(key): o[key] = s[key]
    out.append(o)
for p in sorted(glob.glob(os.path.join(SRC, 'voices', '*.m*'))):
    n, e = os.path.splitext(os.path.basename(p)); block('voice-' + n, open(p, 'rb').read(), 'audio/mpeg' if e == '.mp3' else 'audio/mp4')

# ---------- one file
html = read(os.path.join(SRC, 'index.html'))
html = html.replace('/*{{FONTS}}*/', fonts).replace('/*{{STYLE}}*/', style)
first = [b for a, b in blocks if a == 'cover-alive']; rest = [b for a, b in blocks if a != 'cover-alive']
html = html.replace('<!--{{FIRST}}-->', '\n'.join(first) + f'\n<script>window.__SCENES={json.dumps(out, separators=(",", ":"))}</script>')
html = html.replace('/*{{SCRIPT}}*/', script.strip()).replace('<!--{{ASSETS}}-->', '\n'.join(rest))
open(A.out, 'w', encoding='utf-8').write(html)
for n in dict.fromkeys(notes): print('  ', n)
print(f'{A.out}  {os.path.getsize(A.out) / 1e6:.2f} MB, script {len(script) // 1024} KB, {len(blocks)} pictures')
