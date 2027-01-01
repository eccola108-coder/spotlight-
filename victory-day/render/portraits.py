"""Old photographs of soldiers for the frames and the album: portraits.py <n> <out.png> [samples]"""
from folk import *
from PIL import Image
n, out, spp = int(sys.argv[1]), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 24
reset(n)
kw = dict(calm=True, smile=.7, trim=KHAKI, legs_on=False)
if n == 1:
    E = folk((0, 0, 0), .25, 1, top=KHAKI, hair=None, haircol=BROWN, hs=.34, look=(-.2, 0), belt_=None, **kw)
    sidecap(E, KHAKI, BROWN)
    buttons(E, 4, .13, .42)
elif n == 2:
    E = folk((0, 0, 0), -.25, 1, top=KHAKI, hair='short', haircol=FAIR, hs=.34, look=(.2, 0), eye='#5a6a78', **kw)
    buttons(E, 4, .13, .42)
    medals(E, ((.34, 2),), False)
elif n == 3:
    E = folk((0, 0, 0), .2, .98, top=KHAKI, hair='bob', haircol=CHEST, hs=.34, slim=1, lady=True, look=(-.15, 0), **kw)
    buttons(E, 4, .13, .42)
    sidecap(E, KHAKI, CHEST, .2, lock=False)
elif n == 4:
    E = folk((0, 0, 0), -.2, 1, top='#6e6a50', hair=None, haircol=DARK, hs=.34, look=(.15, 0), **{**kw, 'trim': '#6e6a50'})
    peaked(E, '#6e6a50', RED_, DARK)
    buttons(E, 4, .13, .42)
    medals(E, ((.34, 3),))
grid('bg', 2, 2, lambda u, v: ((u - .5) * 8, 1.6, (v) * 5), mat('bg', '#9a958c', .9))
world([(-1, '#8a8a8a'), (1, '#c8c8c8')], .55)
area((-2.2, -2.8, 3.0), (0, 0, 1.5), 1.2, 190, '#ffffff')
area((2.6, -1.0, 2.2), (0, 0, 1.5), 1.2, 60, '#ffffff')
area((0, 1.3, .6), (0, 1.6, 1.5), 1.0, 40, '#ffffff')
camera((0, -4.2, 1.45), (0, 0, 1.41), 150)
setup(360, 480, spp, .2)
render(out)
a = np.asarray(Image.open(out).convert('RGB'), np.float32) / 255
g = a @ np.array([.3, .6, .1], np.float32)
g = np.clip((g - .04) * 1.12, 0, 1)
g = g + .1 * (g - .5) * 4 * g * (1 - g)
h, w = g.shape
y, x = np.mgrid[0:h, 0:w]
r = np.hypot((x / w - .5) * 1.1, (y / h - .45))
k = np.clip((r - .42) * 2.2, 0, 1)[..., None]
c = np.stack([np.interp(g, [0, .5, 1], v) for v in ([.16, .60, .97], [.11, .48, .90], [.07, .34, .76])], -1)
c = c * (1 - k * .55) + np.array([.93, .86, .72]) * k * .55
c += np.random.default_rng(1).normal(0, .012, (h, w, 1))
Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(out)
