"""The picture on the television: the Rose Bowl field."""
from lib import *
from PIL import Image, ImageDraw, ImageFont

G8 = os.environ.get('GOLOS', '')


def field_tex(path):
    k = 16
    W_, H_ = 120 * k, 54 * k
    im = Image.new('RGB', (W_, H_), '#4f9a55')
    d = ImageDraw.Draw(im)
    for i in range(12):
        if i % 2:
            d.rectangle([i * 10 * k, 0, (i + 1) * 10 * k, H_], fill='#5aa85f')
    d.rectangle([0, 0, 10 * k, H_], fill='#a93545')
    d.rectangle([110 * k, 0, W_, H_], fill='#35538c')
    f = ImageFont.truetype(G8, int(6.4 * k))
    for x, rot in ((5, 90), (115, 270)):
        t = Image.new('RGBA', (H_, 10 * k), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((H_ / 2, 5 * k), 'ROSE BOWL', font=f, fill='#fff7ea', anchor='mm')
        t = t.rotate(rot, expand=True)
        im.paste(t, (int(x * k - t.width / 2), 0), t)
    for i in range(10, 111, 5):
        d.line([i * k, 0, i * k, H_], fill='#f7fbf2', width=5 if i % 10 == 0 else 3)
    for i in range(11, 110):
        for y in (1, 20, 33, 52):
            d.line([i * k, y * k, i * k, (y + 1) * k], fill='#f7fbf2', width=3)
    f2 = ImageFont.truetype(G8, int(4 * k))
    for i, n in zip(range(20, 101, 10), (10, 20, 30, 40, 50, 40, 30, 20, 10)):
        d.text((i * k, 47 * k), str(n)[0] + '  ' + str(n)[1], font=f2, fill='#f7fbf2', anchor='mm')
        t = Image.new('RGBA', (12 * k, 6 * k), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((6 * k, 3 * k), str(n)[0] + '  ' + str(n)[1], font=f2, fill='#f7fbf2', anchor='mm')
        t = t.rotate(180)
        im.paste(t, (i * k - 6 * k, 7 * k - 3 * k), t)
    # the rose at midfield
    cx, cy = 60 * k, 27 * k
    for r, n, c in ((5.4, 6, '#b7323f'), (3.9, 5, '#cf4a55'), (2.5, 4, '#b7323f'), (1.3, 3, '#e07078')):
        for i in range(n):
            a = 2 * pi * i / n + r
            x, y, q = cx + r * .5 * k * math.cos(a), cy + r * .5 * k * math.sin(a), r * .52 * k
            d.ellipse([x - q, y - q, x + q, y + q], fill=c)
    d.rectangle([0, 0, W_ - 1, H_ - 1], outline='#f7fbf2', width=10)
    im.save(path)


def player(x, y, rot, col, helm, pose=0, s=2.5):
    e = empty('p', (x, y, 0), (0, 0, rot), s)
    j, h, w, sk = mat('j' + col, col, .6), mat('h' + helm, helm, .2, coat=1), mat('pant', '#f4ede2', .7), mat('skin', '#b98262', .6)
    lean = .55 if pose == 0 else .2
    for sx in (-.17, .17):
        tube('l', [(sx, .1, .85), (sx * 1.35, -.18 if pose == 0 else .1 * sx * 8, .45), (sx * 1.35, .12, .05)], .1, w, parent=e, res=3)
        sphere('sh', .12, (sx * 1.35, .04, .06), mat('shoe', '#2c2733', .5), (.8, 1.4, .6), seg=10, parent=e)
        tube('a', [(sx * 1.6, -.1 - lean * .4, 1.36), (sx * 2.4, -.3 - lean * .3, 1.05), (sx * 1.8, -.55 - lean * .3, .85 if pose == 0 else 1.2)], .075, sk, parent=e, res=3)
    sphere('b', .3, (0, -.05 - lean * .2, 1.12), j, (.9, .72, 1.2), (lean, 0, 0), 16, parent=e)
    sphere('s', .3, (0, -.1 - lean * .4, 1.38), j, (1.25, .75, .55), (lean, 0, 0), 16, parent=e)
    sphere('h', .2, (0, -.2 - lean * .5, 1.68), h, (.95, 1.1, 1), seg=16, parent=e)


def build(tex):
    field_tex(tex)
    fm = imgmat('field', tex, .9)
    grid('f', 2, 2, lambda u, v: ((u - .5) * 120, (.5 - v) * -54, 0), fm)
    box('gr', (170, 100, .1), (0, 0, -.1), mat('gr', '#4c9152', .9), 0)
    rnd = random.Random(3)
    red, blue = ('#b03343', '#f0d9a6'), ('#35538c', '#f4ede2')
    lx = 6
    for i in range(7):
        y = -6.6 + i * 2.2
        player(lx + 1.45, y, -pi / 2, *blue)
        player(lx - 1.45, y, pi / 2, *red)
    for (x, y, r, c, p) in ((lx - 6, 0, pi / 2, red, 1), (lx - 8.5, 1.8, pi / 2, red, 1), (lx - 1, 13, pi / 2, red, 1), (lx - 1.5, -14, pi / 2, red, 1), (lx + 6, 3, -pi / 2, blue, 1), (lx + 6, -4, -pi / 2, blue, 1), (lx + 7, 13, -pi / 2, blue, 1), (lx + 9, -12, -pi / 2, blue, 1)):
        player(x, y, r, *c, pose=p)
    # stands with people: one mesh of little blobs per colour
    cols = ['#b03343', '#f0d9a6', '#35538c', '#f4ede2', '#d8a94e', '#c76f6a', '#6f8fb8', '#5a4a5c']
    sets = {c: ([], []) for c in cols}
    for row in range(26):
        a_, b_ = 76 + row * 1.5, 42 + row * 1.5
        z = 2.4 + row * .95
        n = int(2 * pi * math.sqrt((a_ ** 2 + b_ ** 2) / 2) / 1.05)
        for k in range(n):
            if rnd.random() < .05:
                continue
            t = 2 * pi * k / n
            if math.sin(t) < -.35:
                continue
            x, y = a_ * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)), b_ * math.copysign(abs(math.sin(t)) ** .8, math.sin(t))
            side = cols[:2] if x < 0 else cols[2:4]
            c = rnd.choice(side if rnd.random() < .62 else cols)
            v, f = sets[c]
            o = len(v)
            r = .46
            v += [(x + dx * r, y + dy * r, z + dz * r * 1.5) for dx, dy, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            f += [tuple(o + q for q in t_) for t_ in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
    for c, (v, f) in sets.items():
        add('crowd', v, f, mat('cr' + c, c, .8), smooth=True)
    def bowl(u, v):
        t = -.35 + u * (pi + .7)
        a_, b_ = 74 + v * 42, 40 + v * 42
        return (a_ * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)), b_ * math.copysign(abs(math.sin(t)) ** .8, math.sin(t)), v * 26)
    grid('bowl', 160, 6, bowl, mat('conc', '#8e8494', .9))
    # the board along the field
    box('bd', (150, .6, 5.2), (0, 33.5, 2.6), mat('board', '#8f2f3f', .5), .1)
    for x in (-44, 0, 44):
        text('bt', 'ROSE BOWL', 5.2, (x, 33.1, 2.6), mat('bdt', '#fff3df', .6, emit='#fff3df', estr=.35), font=G8, depth=.05)
    for i, (x, h) in enumerate(((-150, 46), (-90, 62), (-20, 52), (50, 70), (120, 55), (190, 60))):
        sphere('hl', 1, (x, 235, 0), mat('hillp', '#8d7fa8', 1), (70, 30, h), seg=48)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reset(3)
    build(a[4])
    world([(-1, '#c9b7cf'), (0, '#ffd0a0'), (.15, '#f6b7a0'), (.5, '#8fa3d6'), (1, '#6d86c4')], 1.0)
    sun((-.6, .5, -.55), 3.2, '#ffd9b0', 3)
    camera((12, -52, 20), (4.5, 6, 4.2), 36)
    setup(int(a[0]), int(a[1]), int(a[2]), exposure=.1)
    render(a[3])
