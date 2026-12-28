"""python3 build.py [out.html] — one offline page from src/. Put recordings into src/voice/<id>.mp3 when there are some."""
import sys, os, json, base64, glob
here = os.path.dirname(os.path.abspath(__file__)); s = here + '/src/'; out = sys.argv[1] if len(sys.argv) > 1 else here + '/Ordering_flowers_offline.html'
rd = lambda f: open(s + f, encoding='utf8').read(); b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode(); name = lambda f: os.path.basename(f).split('.')[0]
font = lambda f, fam, rng, w: f"@font-face{{font-family:{fam};font-weight:{w};font-display:block;src:url(data:font/woff2;base64,{b64(s + 'fonts/' + f)}) format('woff2');unicode-range:{rng}}}\n"
css = font('golos-text-latin-wght-normal.woff2', 'Golos', 'U+0000-00FF,U+2000-206F,U+2122', '400 900') + font('golos-text-cyrillic-wght-normal.woff2', 'Golos', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116', '400 900')
css += font('ipa-latin.woff2', 'Signs', 'U+0000-00FF', '100 900') + font('ipa-latin-ext.woff2', 'Signs', 'U+0100-02FF', '100 900') + rd('style.css')      # Signs = Noto Sans, only the letters of the transcriptions
media = dict(models={name(f): b64(f) for f in sorted(glob.glob(s + 'models/*.gz'))}, pictures={name(f): b64(f) for f in sorted(glob.glob(s + 'pictures/*.webp'))})
js = "const MEDIA = JSON.parse(document.getElementById('media').textContent), VOICE = " + json.dumps({name(f): 'data:audio/mpeg;base64,' + b64(f) for f in glob.glob(s + 'voice/*.mp3')}) + ';\n' + '\n'.join(rd(f) for f in ('words.js', 'sound.js', 'input.js', 'shaders.js', 'flowers3d.js', 'main.js'))
h = rd('index.html')
for k, v in (('/*STYLE*/', css), ('/*MEDIA*/', json.dumps(media)), ('/*THREE*/', rd('three.min.js')), ('/*SCRIPT*/', js)): a, b = h.split(k, 1); h = a + v + b
open(out, 'w', encoding='utf8').write(h); print('%.2f MB' % (len(h) / 1e6))
