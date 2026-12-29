# python3 pictures.py <uploads dir> <carroll.jpg> <tall frame .webp from alice-looking-glass/tools/frame.py with OW, OH = 690, 860> <out dir>
# Paintings -> webp, the portrait hung in the golden frame, the ten un- pictures cut from their two sheets, small round vignettes, and the quiet paper of the task pages.
# carroll.jpg: Lewis Carroll's self-portrait, public domain, commons.wikimedia.org/wiki/File:LewisCarrollSelfPhoto.jpg
# paper.webp belongs to ../unbirthday-presents/img (exercises 3 and 4)
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as G
up, photo, frame, out = sys.argv[1:5]
op = lambda k: Image.open(f'{up}/{k}-image.png').convert('RGB')
save = lambda im, n, q=86: im.save(f'{out}/{n}.webp', quality=q, method=6)
P = {'rabbit':'174043fa','boat':'40ff5b81','cat':'4a2ca09f','mirror':'22e0d60a','cravat':'29c830d9','king-queen':'5ed81a46','unbirthday':'6bda44d4','paper':'d814ad7f'}
for n, k in P.items(): save(op(k), n)
# paper: a pale sky wash running down into cream, with the grain of watercolour paper
rng = np.random.default_rng(3); W, H = 1672, 941
def noise(s): a = G(rng.standard_normal((H, W)), s); return a/a.std()
yy = np.mgrid[0:H, 0:W][0]/H
t = np.clip(yy*1.15-.08+.10*noise(120)+.05*noise(45), 0, 1)[..., None]
col = np.array([222, 233, 247.])*(1-t)+np.array([253, 245, 231.])*t
col += (1.5*noise(1.1)+1.3*noise(2.4))[..., None]
blank = Image.fromarray(col.clip(0, 255).astype(np.uint8)); save(blank, 'blank', 80)
# the portrait: Carroll's own photograph behind the tall frame, on the same paper
fr = Image.open(frame).convert('RGBA'); FW, FH = 993.75, 1163.75; OW, OH = 690, 860
h = 880; z = h/(FH-90); fw, fh = round(FW*z), round(FH*z); fr = fr.resize((fw, fh), Image.LANCZOS)
cx, cy = 1262, 470; ow, oh = OW*z+8, OH*z+8
ph = Image.open(photo).convert('RGB'); s = max(ow/ph.width, oh/ph.height)*1.0; ph = ph.resize((round(ph.width*s), round(ph.height*s)), Image.LANCZOS)
ph = ph.crop((round((ph.width-ow)/2), 0, round((ph.width-ow)/2)+round(ow), round(oh)))
m = Image.new('L', (ph.width*3, ph.height*3), 0)
from PIL import ImageDraw
ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width-1, m.height-1), 190*z*3, fill=255); m = m.resize(ph.size, Image.LANCZOS)
im = blank.copy(); im.paste(ph, (round(cx-ph.width/2), round(cy-ph.height/2)), m); im = im.convert('RGBA'); im.alpha_composite(fr, (round(cx-fw/2), round(cy-fh/2))); save(im.convert('RGB'), 'portrait')
print('frame left edge', cx-(OW/2+92)*z)
# the un- pictures: every cell widened to 16:9 by mirroring its plain paper
def cell(sheet, box, name):
    a = np.asarray(sheet.crop(box)); h, w = a.shape[:2]; tw = round(h*16/9); pad = max(0, tw-w); l = pad//2
    if pad:                        # only the 78 empty pixels at each edge are repeated, back and forth
        E = lambda s, n: np.concatenate([s[:, ::-1] if i%2 == 0 else s for i in range(n//s.shape[1]+1)], 1)[:, :n]
        a = np.concatenate([E(a[:, :78][:, ::-1], l)[:, ::-1], a, E(a[:, -78:], pad-l)], 1)
    im = Image.fromarray(a); im = im.resize((900, round(900*im.height/im.width)), Image.LANCZOS); save(im, name)
s1, s2 = op('b7b002a5'), op('b0892f08'); print(s1.size, s2.size)
def grid(sheet, cols, rows):       # find the white gaps
    g = np.asarray(sheet.convert('RGB')).astype(int); white = (g.min(2) > 250)
    def runs(v):
        r, st = [], None
        for i, x in enumerate(list(v)+[True]):
            if not x and st is None: st = i
            if x and st is not None:
                if i-st > 100: r.append((st+4, i-4))
                st = None
        return r
    xs, ys = runs(white.mean(0) > .9), runs(white.mean(1) > .9); assert len(xs) == cols and len(ys) == rows, (xs, ys); return xs, ys
xs, ys = grid(s1, 3, 2)
for r, names in enumerate([['friendly', 'happy', 'lucky'], ['unfriendly', 'unhappy', 'unlucky']]):
    for c, n in enumerate(names): cell(s1, (xs[c][0], ys[r][0], xs[c][1], ys[r][1]), 'w-'+n)
xs, ys = grid(s2, 2, 2)
for r, names in enumerate([['kind', 'real'], ['unkind', 'unreal']]):
    for c, n in enumerate(names): cell(s2, (xs[c][0], ys[r][0], xs[c][1], ys[r][1]), 'w-'+n)
# round vignettes
def face(im, box, n): save(im.crop(box).resize((300, 300), Image.LANCZOS), 'f-'+n)
face(op(P['cravat']), (735, 185, 925, 375), 'alice'); face(op(P['cravat']), (1170, 20, 1490, 340), 'humpty')
face(op(P['cat']), (740, 60, 1420, 740), 'wonder'); p = Image.open(photo).convert('RGB'); w = p.width; face(p, (int(w*.18), int(w*.1), int(w*.82), int(w*.74)), 'carroll')
