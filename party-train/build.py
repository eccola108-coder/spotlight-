"""python3 build.py frames_dir extras_dir [out.html] — frames -> films, stills and pictures, one offline page. Recordings go into src/voice/<id>.mp3."""
import sys, os, io, json, base64, subprocess, glob; import numpy as np; from PIL import Image, ImageFilter
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); fr, ex = sys.argv[1:3]; out = sys.argv[3] if len(sys.argv) > 3 else here + '/The_Party_Train_offline.html'; cache = fr + '/_made'; os.makedirs(cache, exist_ok=True)
INFO = json.load(open(here + '/films.json')); b64 = lambda b: base64.b64encode(b).decode(); rb = lambda f: open(f, 'rb').read()
def newer(dst, src): return os.path.exists(dst) and all(os.path.getmtime(s) <= os.path.getmtime(dst) for s in src)
def jpg(a, size, q=84): im = Image.fromarray(a).resize(size, Image.LANCZOS); f = io.BytesIO(); im.save(f, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=1); return f.getvalue()
def encode(frames, fps, dst, crf, reps=4):
    h, w = frames[0].shape[:2]; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-threads', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-x264-params', 'ref=16:bframes=0:keyint=999:scenecut=0:aq-mode=2', '-level', '5.1', '-movflags', '+faststart', '-an', dst], stdin=subprocess.PIPE)
    for _ in range(reps): [p.stdin.write(f.tobytes()) for f in frames]
    p.stdin.close(); assert p.wait() == 0
def order(n, pp): i = list(range(n)); i = i + i[-2:0:-1] if pp else i; j = i.index(n // 4); return i[j:] + i[:j]          # the film starts with the still picture
def one(n):
    N, pp, fps = INFO[n]; src = sorted(glob.glob(f'{ex}/{n}/*.png')) if n.startswith('cover') else [f'{fr}/{n}/{i:02d}.png' for i in range(N)]; o = order(N, pp); f1, f2, f3 = (f'{cache}/{n}.{e}' for e in ('mp4', 'jpg', 't.jpg'))
    if len(src) < N or not all(map(os.path.exists, src)):       # not ready yet: the first picture there is, or nothing
        s = [q for q in src if os.path.exists(q)][:1]
        if s: im = np.asarray(Image.open(s[0]).convert('RGB')); return n, None, (jpg(im, (im.shape[1] * 5 // 6, im.shape[0] * 5 // 6), 80), jpg(im, (400, 300), 80))
        return n, None, (jpg(np.full((300, 400, 3), 205, np.uint8), (400, 300)),) * 2
    if not all(newer(q, src) for q in (f1, f2, f3)):
        A = np.stack([np.asarray(Image.open(s).convert('RGB')) for s in src]); med = np.median(A, 0).astype(np.float32); F = []
        for a in A:      # what stands still is the middle of all the frames: no flicker, less noise
            d = np.abs(a.astype(np.float32) - med).max(-1); m = Image.fromarray(np.clip((d - 5) * 28, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4)); m = np.clip(np.asarray(m, np.float32) / 255 * 1.5, 0, 1)[..., None]; F.append(np.clip(med + (a - med) * m + .5, 0, 255).astype(np.uint8))
        big = n.startswith('cover'); [encode([F[i] for i in o], fps, f1, q) for q in (25, 28, 31) if q == 25 or os.path.getsize(f1) > (900e3 if big else 400e3)]; h, w = F[0].shape[:2]; open(f2, 'wb').write(jpg(F[o[0]], (w, h) if big else (800, 600), 80)); open(f3, 'wb').write(jpg(F[o[0]], (400, 300), 80))
    return n, rb(f1), (rb(f2), rb(f3))
def webp(im, w, q=84): im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width > w else im; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, alpha_quality=92); return b64(b.getvalue())
def rail(im, k=192):
    """the last k columns (one sleeper) and the first k are the same place: join them along the seam that is seen least"""
    a = np.asarray(im, np.float32); L, R = a[:, :k], a[:, -k:]; D = ((L - R) ** 2).sum(-1); C = D.copy(); h = len(C); inf = np.full(1, 1e12)
    for y in range(1, h): p = C[y - 1]; C[y] += np.minimum(p, np.minimum(np.r_[inf, p[:-1]], np.r_[p[1:], inf]))
    x = [int(C[-1].argmin())]
    for y in range(h - 2, -1, -1): i = x[-1]; j = max(0, i - 1); x.append(j + int(C[y, j:i + 2].argmin()))
    m = np.clip((np.arange(k)[None] - np.array(x[::-1])[:, None]) / 3 + .5, 0, 1)[..., None]; q = a[:, :-k].copy(); q[:, :k] = R * (1 - m) + L * m; return Image.fromarray(np.clip(q + .5, 0, 255).astype(np.uint8), 'RGBA')
SIZE = dict(car=2016, win=600, bld=560, table=1300, fl=220, app=240, pal=520, track=1344, engine=760, gift=460, gift2=560, ring=900, tub=1300, rocket=340, poster=1100, tail=240, wheel=200)
if __name__ == '__main__':
    with ThreadPoolExecutor(int(os.environ.get('JOBS', 3))) as p: got = list(p.map(one, INFO))
    m = dict(v={}, j={}, t={}, i={}); miss = [n for n, v, _ in got if not v]
    for n, v, (a, b) in got:
        if v: m['v'][n] = b64(v)
        m['j'][n] = b64(a)
        if not n.startswith('cover') and n != 'conductor': m['t'][n] = b64(b)
    def pic(f):
        n = os.path.basename(f)[:-4]; g = f'{cache}/{n}.webp.txt'
        if not newer(g, [f, __file__]): im = Image.open(f).convert('RGBA'); open(g, 'w').write(webp(rail(im) if n == 'track' else im, SIZE.get(n) or SIZE[n.split('_')[0].rstrip('0123456789')], 88 if n.startswith('car') else 82))
        return n, open(g).read()
    with ThreadPoolExecutor(3) as p: m['i'] = dict(p.map(pic, sorted(glob.glob(ex + '/*.png'))))
    s = here + '/src/'; rd = lambda f: open(s + f, encoding='utf8').read(); font = lambda f, fam, rng, w: f"@font-face{{font-family:{fam};font-weight:{w};font-display:block;src:url(data:font/woff2;base64,{b64(rb(s + 'fonts/' + f))}) format('woff2');unicode-range:{rng}}}\n"
    rus = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'; css = font('golos-text-latin-wght-normal.woff2', 'Golos', 'U+0000-00FF,U+2000-206F,U+2122', '400 900') + font('golos-text-cyrillic-wght-normal.woff2', 'Golos', rus, '400 900')
    css += font('ipa-latin.woff2', 'Signs', 'U+0000-00FF', '100 900') + font('ipa-latin-ext.woff2', 'Signs', 'U+0100-02FF,U+1D00-1DBF', '100 900') + font('ipa-greek.woff2', 'Signs', 'U+0370-03FF', '100 900') + rd('style.css')      # Signs = Noto Sans, only the letters of the transcriptions
    v = {os.path.basename(f)[:-4]: 'data:audio/mpeg;base64,' + b64(rb(f)) for f in glob.glob((os.environ.get('VOICE_DIR') or s + 'voice') + '/*.mp3')}; js = '\n'.join(rd(f) for f in ('words.js', 'sound.js', 'input.js', 'main.js')).replace('const VOICE = {};', 'const VOICE = ' + json.dumps(v) + ';')
    h = rd('index.html').replace('/*STYLE*/', css).replace('/*MEDIA*/', json.dumps(m)).replace('/*SCRIPT*/', js); open(out, 'w', encoding='utf8').write(h)
    print('%.2f MB' % (len(h) / 1e6), 'films', round(sum(map(len, m['v'].values())) / 1e6, 2), 'pictures', round(sum(map(len, m['i'].values())) / 1e6, 2), 'missing:', miss, {n: round(len(x) / 1e3) for n, x in sorted(m['v'].items(), key=lambda q: -len(q[1]))[:8]})
