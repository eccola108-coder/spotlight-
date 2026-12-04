"""Build one self-contained HTML (fonts, libs, Elliott voice clips inlined) that opens offline
on an iPad / any browser and can be uploaded to Neocities as a single file.
Usage:  python3 tools/build_offline.py [index.html] [Output.html]"""
import base64, re, sys, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
out = sys.argv[2] if len(sys.argv) > 2 else 'Are_you_hungry_Monster_Cafe.html'
P = lambda *a: os.path.join(ROOT, *a)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
html = open(P(src), encoding='utf-8').read()

fonts = open(P('fonts', 'fonts.css')).read()
fonts = re.sub(r"url\(([^)]+\.woff2)\)", lambda m: f"url(data:font/woff2;base64,{b64(P('fonts', m.group(1)))})", fonts)
html = html.replace('<link rel="stylesheet" href="fonts/fonts.css">', f'<style>{fonts}</style>')
html = html.replace('<link rel="stylesheet" href="lib/riso-kit.css">', f"<style>{open(P('lib', 'riso-kit.css')).read()}</style>")
for js in ['riso-food.js', 'riso-monsters.js', 'riso-fx.js']:
    html = html.replace(f'<script src="lib/{js}"></script>', f"<script>{open(P('lib', js)).read()}</script>")
voice = {f[:-4]: 'data:audio/mpeg;base64,' + b64(P('audio', 'elliott', f)) for f in sorted(os.listdir(P('audio', 'elliott'))) if f.endswith('.mp3') and not f.startswith('_')}
html = html.replace('<script>\n(() => {', '<script>window.__VOICE=' + json.dumps(voice) + ';</script>\n<script>\n(() => {', 1)
assert 'window.__VOICE={' in html and 'src="lib/' not in html and 'href="fonts/' not in html and 'href="lib/' not in html
open(P(out), 'w', encoding='utf-8').write(html)
print(out, round(len(html) / 1024), 'KB,', len(voice), 'voice clips')
