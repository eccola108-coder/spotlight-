"""Seamless detail maps, six greyscale surfaces packed into two RGB pictures.
D0: R wood, G knitting, B felt     D1: R clay, G wallpaper, B cardboard
python textures.py <out folder>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 1024; rng = np.random.default_rng(5); out = sys.argv[1]
fx = np.fft.fftfreq(N)[None, :]*N; fy = np.fft.fftfreq(N)[:, None]*N
def norm(a, lo=1, hi=99):
    p, q = np.percentile(a, [lo, hi]); return np.clip((a-p)/(q-p), 0, 1)
def noise(sx, sy, p=1.0, seed=0):                     # filtered white noise repeats by itself
    r = np.random.default_rng(seed).standard_normal((N, N)); k = np.sqrt((fx/sx)**2+(fy/sy)**2)+1e-6
    f = np.fft.fft2(r)*np.exp(-(k**2)/2)*(1/np.maximum(k, .15)**p); f[0, 0] = 0; return np.real(np.fft.ifft2(f))
def wrap_blur(im, r):
    a = np.asarray(im, 'f4') if not isinstance(im, np.ndarray) else im
    g = np.exp(-2*(np.pi*r/N)**2*(fx**2+fy**2)); return np.real(np.fft.ifft2(np.fft.fft2(a)*g))
Y, X = np.mgrid[0:N, 0:N]/N

# wood: grain runs along x
warp = norm(noise(1.6, 5, .6, 1))*2-1; rings = .5+.5*np.sin(2*np.pi*(Y*13+warp*.62)); fine = norm(noise(9, 210, .15, 2)); pores = norm(noise(22, 330, 0, 3))
wood = .50*rings**1.6+.36*fine+.14*(noise(4, 14, .4, 4)*0+norm(noise(4, 14, .4, 4))); wood = wood-.38*(pores > .86)*(pores-.86)/.14
wood = norm(wood, .5, 99.5)

# knitting: 14 columns x 14 rows of V stitches with twisted yarn
C = 14; u = X*C; v = Y*C; knit = np.zeros((N, N)); yarn = noise(200, 200, .2, 6); yarn = norm(yarn)
for sgn, cx in ((1, .27), (-1, .73)):
    for dy in (-1, 0, 1):
        x = (u % 1)-cx; y = (v % 1)-.5-dy; a = math.radians(21*sgn); xr = x*math.cos(a)+y*math.sin(a); yr = -x*math.sin(a)+y*math.cos(a)
        d = np.sqrt((xr/.215)**2+(yr/.93)**2); h = np.sqrt(np.clip(1-d**2, 0, 1))*(1-.42*np.clip(yr+.25, 0, 1))
        tw = .5+.5*np.sin((yr*17+xr*13*sgn)*1.55); h = h*(.86+.14*tw); knit = np.maximum(knit, h)
knit = np.clip(knit**.8*(.88+.24*(yarn-.5)), 0, 1)

# felt: thousands of short soft fibres
im = Image.new('L', (N, N), 118); d = ImageDraw.Draw(im)
for i in range(15000):
    x, y = rng.uniform(0, N, 2); a = rng.uniform(0, 6.283); k = rng.uniform(-.05, .05); L = int(rng.uniform(14, 46)); c = int(np.clip(rng.normal(128, 46), 0, 255)); pts = []
    for s in range(0, L, 5): pts.append((x, y)); x += 5*math.cos(a); y += 5*math.sin(a); a += k*5
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            q = [(px+ox, py+oy) for px, py in pts]
            if any(-9 < px < N+9 and -9 < py < N+9 for px, py in q): d.line(q, fill=c, width=2)
felt = norm(wrap_blur(im, 1.1)*.8+norm(noise(16, 16, .7, 8))*22)

# clay, plaster, snow: soft unevenness and small grains
clay = norm(.7*norm(noise(6, 6, 1.0, 11))+.22*norm(noise(70, 70, .3, 12))+.2*norm(noise(300, 300, 0, 13)))

# wallpaper: sprigs and snow stars on a half-drop repeat, drawn four times larger
Z = 4; wp = Image.new('L', (N*Z//2, N*Z//2), 0); d = ImageDraw.Draw(wp); S = N*Z//2
def sprig(cx, cy, s, rot):
    def P(r, a): a += rot; return (cx+r*s*math.sin(a), cy-r*s*math.cos(a))
    d.line([P(1, math.pi), P(.2, math.pi), P(.95, 0)], fill=230, width=int(s*.055))
    for k in range(5):
        t = -.62+k*.34
        for sg in (-1, 1):
            bx, by = P(abs(t), 0 if t > 0 else math.pi); ang = rot+sg*.95; L = .52-.06*k; q = []
            for w in np.linspace(0, 1, 9): q.append((w, .085*math.sin(math.pi*w)**.8))
            pts = [(bx+s*L*w*math.sin(ang)+s*o*math.cos(ang), by-s*L*w*math.cos(ang)+s*o*math.sin(ang)) for w, o in q]+[(bx+s*L*w*math.sin(ang)-s*o*math.cos(ang), by-s*L*w*math.cos(ang)-s*o*math.sin(ang)) for w, o in reversed(q)]
            d.polygon(pts, fill=230)
def flake(cx, cy, s):
    for k in range(6):
        a = k*math.pi/3; e = (cx+s*math.sin(a), cy-s*math.cos(a)); d.line([(cx, cy), e], fill=255, width=int(s*.13)); d.ellipse([e[0]-s*.13, e[1]-s*.13, e[0]+s*.13, e[1]+s*.13], fill=255)
        for sg in (-1, 1): b = (cx+.55*s*math.sin(a), cy-.55*s*math.cos(a)); d.line([b, (b[0]+.33*s*math.sin(a+sg*1.05), b[1]-.33*s*math.cos(a+sg*1.05))], fill=255, width=int(s*.1))
q = S/4
for i in range(4):
    for j in range(4):
        cx, cy = (i+.5)*q, (j+.5)*q
        if (i+j) % 2 == 0: sprig(cx, cy, q*.36, .22 if (i-j) % 4 == 0 else -.22)
        else: flake(cx, cy, q*.17)
wall = np.asarray(wp.resize((N, N), Image.LANCZOS), 'f4')/255; wall = np.clip(wall*(.86+.2*(norm(noise(150, 150, .1, 21))-.5))+.06*norm(noise(200, 200, .1, 22)), 0, 1)

# cardboard: faint flutes, paper fibres
card = norm(.35*(.5+.5*np.sin(2*np.pi*Y*46))+.5*norm(noise(60, 200, .4, 31))+.5*norm(noise(4, 4, .8, 32)))
sv = lambda n, ch: Image.fromarray((np.stack(ch, -1)*255).round().astype('u1')).save(f'{out}/{n}.png')
sv('d0', (wood, knit, felt)); sv('d1', (clay, wall, card)); print('ok')
