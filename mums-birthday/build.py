#!/usr/bin/env python3
"""Makes Mums_Birthday.html (one file, works offline) from src/ and the pictures.

  python3 build.py                          pictures from render/out/ (made by render/shots.py and render/pack.py)
  python3 build.py --pics DIR --scenes FILE --out FILE

Needs Python with Pillow, and node with esbuild. esbuild is looked for in $DECK_TOOLS/node_modules; if it is not there
it is installed with npm into a temporary folder (never into the repository).
A scene whose picture is missing gets a plain colour.
"""
import argparse, base64, glob, io, json, os, subprocess, sys, tempfile
from PIL import Image, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--scenes', default=os.path.join(SRC, 'scenes.json'))
ap.add_argument('--pics', default=os.path.join(HERE, 'render', 'out'))
ap.add_argument('--out', default=os.path.join(HERE, 'Mums_Birthday.html'))
ap.add_argument('--quality', type=int, default=84)
ap.add_argument('--tools', default=os.environ.get('DECK_TOOLS', ''))
A = ap.parse_args()
read = lambda p: open(p, encoding='utf-8').read()
b64 = lambda b: base64.b64encode(b).decode()
notes = []

# ---------- script, style, fonts
def esbuild():
    dirs = [A.tools, os.path.join(os.environ.get('MUM_S', ''), 'work', 'deck'), os.path.join(tempfile.gettempdir(), 'deck-esbuild')]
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
def webp(im, q=None, **k):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q or A.quality, method=5, **k); return b.getvalue()
def thumb(im):
    t = im.convert('RGB').resize((96, max(1, round(96 * im.height / im.width))), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3.2))
    t = ImageEnhance.Color(t).enhance(1.25)
    return 'data:image/webp;base64,' + b64(webp(t, 72))
blocks = []
def block(aid, data, mime='image/webp'):
    blocks.append((aid, f'<script type="text/plain" id="a:{aid}" data-mime="{mime}">{b64(data)}</script>')); return aid

def fit(e, M, sid):
    """places given by name are looked up in the points that were measured in the 3D scene"""
    e = dict(e); P = M.get('points', {}); win = M.get('window', [.1, .1, .9, .6])
    if e.get('poly') == 'window': x0, y0, x1, y1 = win; e['poly'] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    if isinstance(e.get('points'), str): v = P.get(e['points'], []); e['points'] = [q for n, q in v.items() if n != e.get('not')] if isinstance(v, dict) else v; e.pop('not', None)
    elif e.get('points') and isinstance(e['points'][0], str): e['points'] = [q for n in e['points'] for q in P.get(n, [])[::2]]
    if e['type'] in ('candles', 'sparkle', 'notes', 'stars') and not e['points']: notes.append(f'no places for {e["type"]}: {sid}'); return None
    if 'at' in e:
        if e['at'] not in P: notes.append(f'no place {e["at"]}: {sid}'); return None
        e['x'], e['y'] = P[e['at']][0], round(P[e['at']][1] + e.pop('dy', 0), 4); e.pop('at')
    return e

out = []
for s in json.loads(read(A.scenes))['scenes']:
    sid = s['id']; d = os.path.join(A.pics, sid); mp = os.path.join(d, 'meta.json')
    if not os.path.exists(mp): notes.append('no picture: ' + sid); im = Image.new('RGB', (160, 100), '#c9a08c'); out.append({'id': sid, 'pic': [1600, 1000], 'thumb': thumb(im), 'ba': block(sid + '-ba', webp(im)), 'wake': s.get('wake', {}), 'effects': []}); continue
    M = json.loads(read(mp)); o = {'id': sid, 'pic': M['pic'], 'thumb': thumb(Image.open(f'{d}/ba.webp')), 'd0': M['d0'], 'centres': M['centres'], 'wake': s.get('wake', {})}
    # how far the view turns: the room behind the people slides by about 50 units of 1600
    o['amp'] = round(min(170, 50 / max(.12, M['d0'] - M['far'])), 1)
    for k in ('ba', 'fa', 'bw', 'fw', 'geo', 'mb', 'mf'):
        if os.path.exists(f'{d}/{k}.webp'): o[k] = block(f'{sid}-{k}', open(f'{d}/{k}.webp', 'rb').read())
    if 'bw' in o: o['dusk'] = thumb(Image.open(f'{d}/bw.webp'))
    fr = sorted(glob.glob(f'{d}/loop_*.webp'))
    if fr and s.get('fps'): o['loop'] = dict(frames=[block(f'{sid}-loop{i:02d}', open(p, 'rb').read()) for i, p in enumerate(fr)], box=[round(v, 5) for v in M['box']], fps=s['fps'], rounds=s['rounds'])
    o['effects'] = [e for e in (fit(e, M, sid) for e in s.get('effects', [])) if e]
    for key in ('focus', 'full'):
        if s.get(key): o[key] = s[key]
    out.append(o)
for p in sorted(glob.glob(os.path.join(SRC, 'voices', '*.m*'))):
    n, e = os.path.splitext(os.path.basename(p)); block('voice-' + n, open(p, 'rb').read(), 'audio/mpeg' if e == '.mp3' else 'audio/mp4')

# ---------- one file
html = read(os.path.join(SRC, 'index.html'))
html = html.replace('/*{{FONTS}}*/', fonts).replace('/*{{STYLE}}*/', style)
first = [b for a, b in blocks if a.startswith('cover-')]; rest = [b for a, b in blocks if not a.startswith('cover-')]
html = html.replace('<!--{{FIRST}}-->', '\n'.join(first) + f'\n<script>window.__SCENES={json.dumps(out, separators=(",", ":"))}</script>')
html = html.replace('/*{{SCRIPT}}*/', script.strip()).replace('<!--{{ASSETS}}-->', '\n'.join(rest))
open(A.out, 'w', encoding='utf-8').write(html)
for n in dict.fromkeys(notes): print('  ', n)
print(f'{A.out}  {os.path.getsize(A.out) / 1e6:.2f} MB, script {len(script) // 1024} KB, {len(blocks)} pictures')
