"""Packs everything into one offline file, Five_Festive_Windows.html
python build.py [folder with the rendered PNGs]   (needs numpy, scipy, pillow and ffmpeg)
Graded pictures are cached in img/ so the page can be rebuilt without rendering again."""
import base64, json, multiprocessing, os, subprocess, sys
import numpy as np
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D+'/render')
from grade import grade
OUT = sys.argv[1] if len(sys.argv) > 1 else D+'/render/out'
os.makedirs(D+'/img', exist_ok=True); b64 = lambda b: base64.b64encode(b).decode()

# ---- pictures
def pic(src, name, size, q, bloom=.55):
    p, w = f'{OUT}/{src}.png', f'{D}/img/{name}.webp'
    if os.path.exists(p) and (not os.path.exists(w) or os.path.getmtime(p) > os.path.getmtime(w)):
        im = grade(Image.open(p), bloom); im = im.resize(size, Image.LANCZOS) if size and im.size != size else im
        im.save(w, 'WEBP', quality=q, method=6)
    return b64(open(w, 'rb').read()) if os.path.exists(w) else None
img = {'day': pic('day', 'day', None, 84, .25), 'open': pic('open', 'open', None, 84, .3), 'night': pic('night', 'night', None, 84, .7), 'wall': pic('wall', 'wall', None, 82, 0)}
for i in range(5): img[f'b{i}'] = pic(f's{i+1}_before', f's{i+1}_before', None, 84); img[f'a{i}'] = pic(f's{i+1}_after', f's{i+1}_after', None, 86)
FRAMES = 37                                                                # between 'before' and 'after', 22 a second
def _frame(n): return pic(f'a{n[0]+1}_f{n[1]:02d}', f'a{n[0]+1}_{n[1]:02d}', None, 72)
ALL = [(i, k) for i in range(5) for k in range(1, FRAMES+1)]
with multiprocessing.get_context('fork').Pool() as pool: done = dict(zip(ALL, pool.map(_frame, ALL)))
film = [[done[i, k] for k in range(1, FRAMES+1) if done[i, k]] for i in range(5)]
img = {k: v for k, v in img.items() if v}

# ---- voice: cut, slow down where the reading is quick, level, join
SR = 44100
def pcm(f, a=0, z=None, tempo=1):
    af = ['-af', f'atempo={tempo}'] if tempo != 1 else []
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), *(['-to', str(z)] if z else []), '-i', f'{D}/voice/{f}.mp3', *af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, 'f4').copy(); n = int(.012*SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    act = x[np.abs(x) > .02]; x *= .11/np.sqrt((act**2).mean()); return np.tanh(x*1.05)
AL = json.load(open(D+'/voice/align.json')); SLOW = {'s1': .95, 's2': .92, 's3': .95, 's4': .98, 's5': .8}
cuts, words = [], {}
for k, tm in SLOW.items():
    a, z = max(0, AL[k][0][1]-.08), AL[k][-1][2]+.14
    cuts.append((k, k, a, z, tm)); words[k] = [[round((x-a)/tm, 3), round((y-a)/tm, 3)] for _, x, y in AL[k]]
W = {'w1': [('gifts', .19, .88), ('displays', 1.24, 2.3), ('decorations', 2.58, 3.84), ('preparations', 3.99, 5.29), ('lamps', 5.45, 6.29), ('fireworks', 6.4, 7.55), ('build', 7.83, 8.43), ('decorate', 8.68, 9.6)],
     'w2': [('make', .15, .86), ('meal', 1.22, 1.9), ('festival', 2.34, 3.38), ('game', 3.6, 4.4), ('have', 4.61, 5.46), ('exchange', 5.62, 6.78), ('wrap', 6.95, 7.68), ('colourful', 7.87, 8.65)],
     'w3': [('christmas day', .16, 1.39), ('britain', 1.64, 2.34), ('people', 2.55, 3.37), ('love', 3.62, 4.41), ('watch', 4.62, 5.47), ('guy fawkes night', 5.66, 7.17), ('house', 7.33, 8.13), ('christmas', 8.26, 9.22)],
     'w4': [('really', 1.3, 2.1), ('beautiful', 2.39, 3.38), ('thanksgiving day', 3.67, 5.13), ('festive', 6.39, 7.46), ('exciting', 7.5, 8.77), ('never', 8.94, 9.7), ('know', 9.93, 10.6)],
     'w5': [('big', 0, .68), ('looks', 2.31, 2.97)],
     'p': [('p1', 0, 1.75), ('p2', 1.99, 3.65), ('p3', 3.93, 5.41), ('p4', 5.82, 7.42), ('p5', 7.68, 9.25)]}
for f, L in W.items(): cuts += [(k, f, a, z, 1) for k, a, z in L]
cuts += [(k, 'q', a, z, .86) for k, a, z in (('t1', .09, 2.28), ('t2', 2.49, 4.51), ('t3', 5.01, 7.3), ('t4', 7.86, 10.08))]
gap = np.zeros(int(.22*SR), 'f4'); buf = [gap]; n = len(gap); clips = {}
for k, f, a, z, tm in cuts:
    x = pcm(f, a, z, tm); clips[k] = [round(n/SR, 3), round((n+len(x))/SR, 3)]; buf += [x, gap]; n += len(x)+len(gap)
raw = np.concatenate(buf).astype('f4').tobytes()
mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', '-f', 'mp3', '-'], input=raw, capture_output=True).stdout

# ---- page
font = lambda fam, f, w, r: f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b64(open(f'{D}/fonts/{f}.woff2','rb').read())}) format('woff2');font-weight:{w};unicode-range:{r}}}\n"
LAT, CYR = 'U+0000-02FF,U+2000-20CF,U+2122', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
fonts = font('Yeseva One', 'yeseva-latin', 400, LAT)+font('Commissioner', 'commissioner-latin', '100 900', LAT)+font('Commissioner', 'commissioner-cyrillic', '100 900', CYR)
rd = lambda f: open(f'{D}/src/{f}', encoding='utf-8').read()
data = 'const DATA='+json.dumps({'img': img, 'film': film, 'voice': b64(mp3), 'clips': clips, 'words': words}, ensure_ascii=False, separators=(',', ':'))+';'
t = rd('index.html')
for k, v in (('/*FONTS*/', fonts), ('/*CSS*/', rd('style.css')), ('/*DATA*/', data), ('/*INPUT*/', rd('input.js')), ('/*APP*/', rd('app.js'))): t = t.replace(k, v, 1)
open(D+'/Five_Festive_Windows.html', 'w', encoding='utf-8').write(t)
print('pictures', sorted(img), 'frames', [len(f) for f in film], 'voice %.1fs %dKB' % (n/SR, len(mp3)//1024), 'page %.2f MB' % (len(t.encode())/1e6))
