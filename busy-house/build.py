"""python3 build.py frames_dir [out.html] — frames -> films, stills, one offline page. Put the recordings into src/voice/<id>.mp3 when they are ready."""
import sys, os, io, json, base64, subprocess, glob, shutil; import numpy as np; from PIL import Image, ImageFilter
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); fr = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else here + '/The_Busy_House_offline.html'; cache = fr + '/_made'; os.makedirs(cache, exist_ok=True)
INFO = json.load(open(here + '/rooms.json')); b64 = lambda b: base64.b64encode(b).decode()
def newer(dst, src): return os.path.exists(dst) and all(os.path.getmtime(s) <= os.path.getmtime(dst) for s in src)
def jpg(a, size, q=84): im = Image.fromarray(a).resize(size, Image.LANCZOS); f = io.BytesIO(); im.save(f, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=1); return f.getvalue()
def encode(frames, fps, dst, crf, reps=4):
    h, w = frames[0].shape[:2]; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-threads', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-x264-params', 'ref=16:bframes=0:keyint=999:scenecut=0:aq-mode=2', '-level', '5.1', '-movflags', '+faststart', '-an', dst], stdin=subprocess.PIPE)
    for _ in range(reps): [p.stdin.write(f.tobytes()) for f in frames]
    p.stdin.close(); assert p.wait() == 0
def order(n, pp): i = list(range(n)); i = i + i[-2:0:-1] if pp else i; k = n // 4; j = i.index(k); return i[j:] + i[:j]          # the film starts with the still picture
def blind(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); r = np.random.default_rng(3); g = np.exp(-(((x / w - .5) / .62) ** 2 + ((y / h - .52) / .66) ** 2)); a = np.array([214, 158, 92], np.float32) + (np.array([255, 233, 190], np.float32) - np.array([214, 158, 92], np.float32)) * g[..., None]; th = r.normal(0, 1, (h, w)).astype(np.float32); th = np.asarray(Image.fromarray(th).filter(ImageFilter.BoxBlur(0)))
    wv = np.repeat(r.normal(0, 1, (h, 1)), w, 1) * 1.7 + np.repeat(r.normal(0, 1, (1, w)), h, 0) * 1.4 + th * 1.2 + 1.5 * np.sin(x / 1.6) * np.sin(y / 1.6); return a + wv[..., None]
STEAM = {'bake': [(607, 198, 135, -26, 1.)], 'tea': [(658, 465, 120, 16, 1.)]}          # x, y, height, drift, size on the 960 x 720 frame
def steam(a, t, spots):
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); al = np.zeros((h, w), np.float32)
    for X, Y, H, D, S in spots:
        v = np.clip((Y - y) / H, 0, 1.3); wx = x - D * v ** 1.3 - S * 9 * np.sin(6.283 * (v * 1.25 - t)) * v - S * 3 * np.sin(6.283 * (v * 3.1 - 2 * t)) * v
        for j in range(6):
            u = (t + j / 6) % 1; r = S * (4 + 15 * u); cy = Y - H * u; al += .62 * np.sin(np.pi * u) ** .75 * np.exp(-((wx - X - S * 4 * np.sin(j * 2.4) * u) / r) ** 2 - ((y - cy) / (r * 1.5)) ** 2)
    al = (1 - np.exp(-al * .75))[..., None]; return np.clip(a * (1 - al) + np.array([255, 250, 243], np.float32) * al + .5, 0, 255).astype(np.uint8)
def one(n):
    N, pp, fps = INFO[n]; src = [f'{fr}/{n}/{i:02d}.png' for i in range(N)]
    if not all(map(os.path.exists, src)): return n, None
    o = order(N, pp); f1, f2, f3 = (f'{cache}/{n}.{e}' for e in ('mp4', 'jpg', 't.jpg')); res = {}
    if not all(newer(q, src) for q in (f1, f2, f3)):
        A = np.stack([np.asarray(Image.open(s).convert('RGB')) for s in src]); med = np.median(A, 0).astype(np.float32); F = []
        for a in A:      # what stands still is the middle of all the frames: no flicker, less noise
            d = np.abs(a.astype(np.float32) - med).max(-1); m = Image.fromarray(np.clip((d - 5) * 28, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4)); m = np.clip(np.asarray(m, np.float32) / 255 * 1.5, 0, 1)[..., None]; F.append(np.clip(med + (a - med) * m + .5, 0, 255).astype(np.uint8))
        if STEAM.get(n): F = [steam(a.astype(np.float32), i / N, STEAM[n]) for i, a in enumerate(F)]
        [encode([F[i] for i in o], fps, f1, q) for q in (25, 28, 31) if q == 25 or os.path.getsize(f1) > 430e3]; open(f2, 'wb').write(jpg(F[o[0]], (800, 600), 80)); open(f3, 'wb').write(jpg(F[o[0]], (400, 300), 80))
    sh = [f'{fr}/{n}/s{i:02d}.png' for i in range(N)]
    if all(map(os.path.exists, sh)):
        g1, g2 = f'{cache}/s_{n}.mp4', f'{cache}/s_{n}.jpg'
        if not (newer(g1, sh) and newer(g2, sh)):
            Bg = blind(600, 800); ink = np.array([92, 62, 66], np.float32); F = []
            for s in sh: a = Image.open(s).getchannel('A').resize((800, 600), Image.LANCZOS); a = a.filter(ImageFilter.GaussianBlur(2.2)); a = np.asarray(a, np.float32)[..., None] / 255 * .90; F.append(np.clip(Bg * (1 - a) + (ink + (Bg - 200) * .12) * a, 0, 255).astype(np.uint8))
            encode([F[i] for i in o], fps, g1, 27); open(g2, 'wb').write(jpg(F[o[0]], (800, 600), 78))
    return n, True
if __name__ == '__main__':
    with ThreadPoolExecutor(int(os.environ.get('JOBS', 3))) as ex: got = dict(ex.map(one, INFO))
    m = dict(v={}, j={}, t={}); miss = [n for n in got if not got[n]]
    for n in INFO:
        for a, e, k in (('v', 'mp4', n), ('j', 'jpg', n), ('t', 't.jpg', n)):
            f = f'{cache}/{n}.{e}'; m[a][k] = b64(open(f if os.path.exists(f) else f'{cache}/_none.jpg', 'rb').read()) if os.path.exists(f) or a != 'v' else None
        for a, e in (('v', 'mp4'), ('j', 'jpg')):
            f = f'{cache}/s_{n}.{e}'
            if os.path.exists(f): m[a]['s_' + n] = b64(open(f, 'rb').read())
    def webp(f, w, q): im = Image.open(f).convert('RGBA'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width > w else im; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=95); return b64(b.getvalue())
    g = Image.open(f'{fr}/house.png').convert('RGB'); k = g.width / 8.6; g = g.crop((round(1.7 * k), g.height - round(.32 * k), round(4.3 * k), g.height)); q = Image.new('RGB', (g.width * 2, g.height)); q.paste(g, (0, 0)); q.paste(g.transpose(Image.FLIP_LEFT_RIGHT), (g.width, 0)); y = io.BytesIO(); q.save(y, 'WEBP', quality=80); m['grass'] = b64(y.getvalue())
    m['house'] = webp(f'{fr}/house.png', 2000, 86); m['dial'] = [webp(f'{fr}/dial{k:02d}.png', 760, 82) for k in range(13)]
    s = here + '/src/'; rd = lambda f: open(s + f, encoding='utf8').read(); font = lambda f, fam, rng, w: f"@font-face{{font-family:{fam};font-weight:{w};font-display:block;src:url(data:font/woff2;base64,{b64(open(s + 'fonts/' + f, 'rb').read())}) format('woff2');unicode-range:{rng}}}\n"
    rus = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'; css = font('golos-text-latin-wght-normal.woff2', 'Golos', 'U+0000-00FF,U+2000-206F,U+2122', '400 900') + font('golos-text-cyrillic-wght-normal.woff2', 'Golos', rus, '400 900')
    css += font('ipa-latin.woff2', 'Signs', 'U+0000-00FF', '100 900') + font('ipa-latin-ext.woff2', 'Signs', 'U+0100-02FF', '100 900') + rd('style.css')      # Signs = Noto Sans, only the letters of the transcriptions
    v = {os.path.basename(f)[:-4]: 'data:audio/mpeg;base64,' + b64(open(f, 'rb').read()) for f in glob.glob(s + 'voice/*.mp3')}; js = '\n'.join(rd(f) for f in ('words.js', 'sound.js', 'input.js', 'main.js')).replace('const VOICE = {};', 'const VOICE = ' + json.dumps(v) + ';')
    h = rd('index.html').replace('/*STYLE*/', css).replace('/*MEDIA*/', json.dumps(m)).replace('/*SCRIPT*/', js); open(out, 'w', encoding='utf8').write(h); print('%.2f MB' % (len(h) / 1e6), 'missing:', miss, {n: round(len(m['v'][n]) / 1e3) for n in m['v'] if m['v'][n]})
