"""python3 build.py [out.html] — one offline page from src/"""
import sys, os, json, base64, glob
here = os.path.dirname(os.path.abspath(__file__)); s = here + '/src/'; out = sys.argv[1] if len(sys.argv) > 1 else here + '/Sound_Lab_offline.html'
rd = lambda f: open(s + f, encoding='utf8').read(); b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode(); name = lambda f: os.path.basename(f).split('.')[0]
font = lambda f, rng, fam='Golos': f"@font-face{{font-family:{fam};font-weight:400 900;font-display:block;src:url(data:font/woff2;base64,{b64(s + 'fonts/' + f)}) format('woff2');unicode-range:{rng}}}\n"
css = font('golos-text-latin-wght-normal.woff2', 'U+0000-00FF,U+2000-206F,U+2122') + font('golos-text-cyrillic-wght-normal.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116')
css += font('ipa-latin.woff2', 'U+0000-00FF', 'Signs') + font('ipa-latin-ext.woff2', 'U+0100-02FF', 'Signs')   # Noto Sans, only the letters of the transcriptions
css += ':root{' + ''.join(f"--p-{name(f)}:url(data:image/{'webp' if f.endswith('webp') else 'jpeg'};base64,{b64(f)});" for f in sorted(glob.glob(s + 'pictures/*.*'))) + '}\n' + rd('style.css')
js = 'const VOICE = ' + json.dumps({name(f): b64(f) for f in sorted(glob.glob(s + 'voice/*.mp3'))}) + ';\n' + '\n'.join(rd(f) for f in ('words.js', 'sound.js', 'input.js', 'main.js'))
h = rd('index.html')
for k, v in (('/*STYLE*/', css), ('/*SCRIPT*/', js)): a, b = h.split(k, 1); h = a + v + b
open(out, 'w', encoding='utf8').write(h); print('%.2f MB' % (len(h) / 1e6))
