"""Puts everything into one file: python3 build.py -> Present_Continuous_Postcard.html"""
import base64, json, pathlib
here = pathlib.Path(__file__).parent
src = lambda n: (here / 'src' / n).read_text('utf-8')
b64 = lambda n: base64.b64encode((here / 'assets' / n).read_bytes()).decode()
font = ''.join(f"@font-face{{font-family:Manrope;font-weight:200 800;src:url(data:font/woff2;base64,{b64(f)}) format('woff2');unicode-range:{r}}}"
               for f, r in (('manrope-cyrillic.woff2', 'U+0400-052F'), ('manrope-latin.woff2', 'U+0000-03FF,U+2000-20CF')))
# the page starts first, the pictures arrive after it one by one
pics = '\n'.join(f"<script>PIC('{n}','data:image/jpeg;base64,{b64(n + '.jpg')}')</script>" for n in ('cover', 'street', 'palace', 'picnic', 'fountain', 'writing'))
# one recording for a sentence: a, s, z = the letter, r = the rule
voice = '<script>window.VOICE=' + json.dumps({f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((here / 'assets/voice').glob('*.mp3'))}) + '</script>'
page = src('index.html')
for mark, text in (('/*FONT*/', font), ('/*CSS*/', src('style.css')), ('/*JS*/', src('app.js')), ('<!--PICTURES-->', pics + '\n' + voice),
                   ('/*THREE*/', (here / 'assets/three.min.js').read_text('utf-8'))):
    page = page.replace(mark, text, 1)
page += '\n' + (here / 'assets/licenses.html').read_text('utf-8')
out = here / 'Present_Continuous_Postcard.html'
out.write_text(page, 'utf-8')
print(out.name, round(len(page) / 1e6, 2), 'MB')
