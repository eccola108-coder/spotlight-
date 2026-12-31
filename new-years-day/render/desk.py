"""New Year resolutions: an open notebook, a jar of notes, cocoa and the evening behind the window."""
from lib import *
from living import mug
from dining import candle, winter_window

HAND = os.environ.get('HAND', '')


def page_tex(path, left):
    from PIL import Image, ImageDraw, ImageFont
    W_, H_ = 1300, 1720
    im = Image.new('RGB', (W_, H_), '#fffaf0')
    d = ImageDraw.Draw(im)
    for i in range(15):
        d.line([70, 330 + i * 92, W_ - 70, 330 + i * 92], fill='#c9d3e6', width=4)
    if not left:
        f = ImageFont.truetype(HAND, 190)
        d.text((W_ / 2, 150), 'New Year', font=f, fill='#a83f4a', anchor='mm')
        d.text((W_ / 2, 318), 'resolutions', font=f, fill='#a83f4a', anchor='mm')
        pts = [(210 + i * 20, 432 + 9 * math.sin(i * .7)) for i in range(45)]
        d.line(pts, fill='#d9a441', width=9, joint='curve')
        f2 = ImageFont.truetype(HAND, 170)
        for i in range(5):
            d.text((150, 610 + i * 230), '%d.' % (i + 1), font=f2, fill='#3f5276', anchor='mm')
    im.save(path)


def notebook(x, y, z, rot, texL, texR):
    e = empty('nb', (x, y, z), (0, 0, rot))
    PW, PH = .30, .40
    cv = mat('cover', '#5f8f86', .5, bump=.3, bscale=90, coat=.1)
    for s in (-1, 1):
        box('cv', (PW + .014, PH + .02, .006), (s * (PW / 2 + .008), 0, .003), cv, .003, parent=e)

        def pg(u, v, s=s, k=0.0):
            t = u if s > 0 else 1 - u
            xx = t * PW
            zz = .006 + .024 * (math.sin(min(1, t * 3.2) * pi / 2)) * (1 - .35 * t) + k
            return (s * (xx + .004), (v - .5) * PH, zz)
        for q in range(5):
            grid('ps', 24, 2, lambda u, v, q=q: (pg(u, v)[0] * (1 - .004 * q), pg(u, v)[1], pg(u, v)[2] - .0035 * (q + 1)), mat('pagee', '#f1e6d3', .9), parent=e)
        o = grid('pg', 60, 8, pg, imgmat('pgL' if s < 0 else 'pgR', texL if s < 0 else texR, .85), parent=e)
    sp = mat('gold', '#d9a441', .22, metal=1)
    for i in range(19):
        yy = -PH / 2 + .02 + i * (PH - .04) / 18
        tube('co', [(-.016, yy, .02), (-.012, yy, .034), (0, yy, .041), (.012, yy, .034), (.016, yy, .02)], .0022, sp, parent=e, res=3)
    rb = mat('ribb', '#a83f4a', .5, sheen=.4)
    grid('rb', 5, 30, lambda u, v: (-.09 + (u - .5) * .012 + .012 * math.sin(v * 5), PH / 2 - v * (PH + .1), .032 + (.0 if v < .8 else -(v - .8) * .13)), rb, parent=e, solid=.001)
    return e


def pencil(x, y, z, rot, col):
    e = empty('pe', (x, y, z), (0, pi / 2, rot))
    lathe('b', [(.006, 0), (.006, .15)], (0, 0, 0), mat('pc' + col, col, .3, coat=.6), 6, parent=e)
    lathe('w', [(.006, .15), (.0015, .172)], (0, 0, 0), mat('pw', '#e8c596', .8), 24, parent=e)
    lathe('t', [(.0017, .1712), (.0002, .177)], (0, 0, 0), mat('pc2' + col, '#3f3a4c', .6), 16, parent=e)
    lathe('m', [(.0063, -.012), (.0063, .002)], (0, 0, 0), mat('gold', '#d9a441', .22, metal=1), 24, parent=e)
    lathe('e', [(.0055, -.024), (.006, -.022), (.006, -.012)], (0, 0, 0), mat('er', '#d98a8a', .8), 24, parent=e)


def jar(x, y, z, s=1):
    e = empty('jar', (x, y, z), (0, 0, .15), s)
    g = mat('jarg', '#ffffff', .02, trans=1, ior=1.2)
    o = lathe('j', [(.06, 0), (.072, .006), (.076, .02), (.076, .15), (.07, .168), (.058, .178), (.058, .2), (.055, .2), (.055, .177), (.067, .165), (.073, .148), (.073, .022), (.068, .009), (.001, .008)], (0, 0, 0), g, 72, parent=e)
    o.visible_shadow = False
    rnd = random.Random(7)
    cols = ['#e9a7a0', '#f3d58c', '#9cc4b4', '#b7a3c9', '#f6ead6', '#d9777c', '#a9bfdf']
    for i in range(46):
        q, a = .052 * math.sqrt(rnd.random()), rnd.random() * 6.3
        zz = .018 + .125 * (i / 46)
        m = mat('nt' + cols[i % 7], cols[i % 7], .85)
        if i % 3:
            box('n', (.036, .026, .005), (q * math.cos(a), q * math.sin(a), zz), m, .001, (rnd.uniform(-.9, .9), rnd.uniform(-.9, .9), rnd.random() * 6), parent=e, seg=1)
        else:
            lathe('n', [(.006, -.022), (.0065, .022)], (q * math.cos(a), q * math.sin(a), zz), m, 18, (rnd.uniform(.6, 1.5), 0, rnd.random() * 6), parent=e)
            lathe('nb', [(.0072, -.002), (.0072, .002)], (q * math.cos(a), q * math.sin(a), zz), mat('ribb', '#a83f4a', .5, sheen=.4), 18, (1.0, 0, a), parent=e)
    rb = mat('ribb', '#a83f4a', .5, sheen=.4)
    lathe('rb', [(.0595, .182), (.061, .184), (.061, .195), (.0595, .197)], (0, 0, 0), rb, 60, parent=e, cap=False)
    for sg in (-1, 1):
        tube('bw', [(0, -.061, .189), (sg * .03, -.068, .204), (sg * .04, -.066, .19), (sg * .02, -.066, .182), (0, -.062, .188)], .0045, rb, parent=e, res=3)
        tube('bt', [(0, -.062, .188), (sg * .012, -.074, .16), (sg * .022, -.081, .125)], .004, rb, parent=e, res=3)
    sphere('bk', .009, (0, -.064, .189), rb, seg=16, parent=e)


def cookie(x, y, z, rot):
    v = []
    n = 60
    for zz, k in ((0, 1), (.007, 1.01), (.011, .95)):
        for i in range(n):
            a = 2 * pi * i / n
            r = .036 * (.72 + .28 * abs(math.cos(a * 2.5)) ** .8) * k
            v.append((r * math.cos(a), r * math.sin(a), zz))
    f = [tuple(range(2 * n, 3 * n)), tuple(reversed(range(n)))]
    for j in range(2):
        f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    e = empty('ck', (x, y, z), rot)
    add('c', v, f, mat('bisc', '#d79a55', .7, var=.4, vscale=30, color2='#b5733a', bump=.3, bscale=90), parent=e)
    v2 = [(p[0] * .82, p[1] * .82, .0115) for p in v[2 * n:]] + [(p[0] * .76, p[1] * .76, .0135) for p in v[2 * n:]]
    f2 = [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    add('ic', v2, f2, mat('icing', '#fffaf2', .35, coat=.3), parent=e)


def build(tmp):
    page_tex(tmp + '/pl.png', True)
    page_tex(tmp + '/pr.png', False)
    Y = 1.0
    wall = mat('walls', '#b7a3b8', .88, bump=.05, bscale=60)
    ww, wh, wz, wx = 1.5, 1.4, .98, .28
    box('w', (4, .1, 4), (wx - ww / 2 - 2, Y + .06, 1.2), wall, 0)
    box('w', (4, .1, 4), (wx + ww / 2 + 2, Y + .06, 1.2), wall, 0)
    box('w', (ww, .1, 1.2), (wx, Y + .06, wz - .6), wall, 0)
    winter_window(wx, Y, wz, ww, wh, '#c9828a')
    # desk
    T = .76
    dk = wood('desk', '#7d4d33', '#b98458', .34, 1.1, 'x', .45)
    for i in range(7):
        box('dt', (3.6, .148, .045), (0, -.62 + i * .15, T - .0225), dk, .004, seg=2)
    notebook(.27, -.18, T, -.12, tmp + '/pl.png', tmp + '/pr.png')
    pencil(.62, -.33, T + .0065, 1.25, '#d8a94e')
    jar(-.02, .17, T, 1.12)
    mug(.70, .09, T, '#a8474f', .5)
    # plate of biscuits
    lathe('pl', [(.05, 0), (.06, .003), (.105, .014), (.107, .017), (.062, .007), (.001, .006)], (.41, .27, T), mat('china', '#fbf7f0', .18, coat=.6), 64)
    for (dx, dy, dz, r) in ((-.03, -.02, .008, (0, .05, .3)), (.035, -.02, .009, (.05, 0, 1.2)), (0, .035, .009, (0, 0, .7)), (.005, 0, .021, (.08, .05, 2.0))):
        cookie(.41 + dx, .27 + dy, T + dz, r)
    candle(.2, .34, .13, T)
    # fir twigs with berries
    fir = mat('fir', '#3f7a5f', .8, var=.5, vscale=9, color2='#2c5a4a')
    rnd = random.Random(2)
    for (bx, by, a, L_) in ((-.32, .02, .5, .34), (-.28, .12, .15, .3), (.86, -.12, 2.2, .3)):
        d = Vector((math.cos(a), math.sin(a), 0))
        tube('tw', [(bx, by, T + .012), tuple(Vector((bx, by, T + .02)) + d * L_ * .5), tuple(Vector((bx, by, T + .012)) + d * L_)], .004, mat('bark', '#5a463d', .9), res=3)
        for i in range(260):
            q = rnd.random()
            sd = rnd.choice((-1, 1))
            aa = a + sd * rnd.uniform(.5, .95)
            p = Vector((bx, by, T + .016)) + d * L_ * q
            ln = .03 * (1.1 - .5 * q)
            c = p + Vector((math.cos(aa), math.sin(aa), rnd.uniform(-.15, .5))) * ln
            sphere('nd', ln, tuple(c), fir, (1, .055, .055), (0, -rnd.uniform(-.1, .4), aa), 6)
        for i in range(5):
            p = Vector((bx, by, T + .03)) + d * L_ * (.15 + .16 * i)
            sphere('be', .011, (p.x + rnd.uniform(-.015, .015), p.y + rnd.uniform(-.015, .015), p.z), mat('berry', '#b8303c', .25, coat=.6), seg=20)
    # string of lights on the window sill and desk
    pts = [(-.9 + i * .13, .47 + .035 * math.sin(i * 1.7), T + .012) for i in range(17)]
    tube('wire', pts, .003, fir, res=2)
    for i in range(33):
        k = i / 2
        a, b = Vector(pts[int(k)]), Vector(pts[min(16, int(k) + 1)])
        p = a.lerp(b, k - int(k))
        sphere('bl', .0095, (p.x, p.y - .012, T + .012), mat('fl', '#ffcf86', .3, emit='#ffb45a', estr=14), (1, 1, 1.3), seg=14)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    reset(3)
    build(a[4])
    world([(-1, '#d8c3b0'), (0, '#e9d3c8'), (1, '#f0e2dc')], .42)
    area((-1.1, -1.2, 1.9), (.25, -.1, .76), .7, 15, '#ffd9ac')
    area((1.5, -.7, 1.7), (.25, -.1, .76), .6, 7, '#ffcf9a')
    area((.3, .9, 1.9), (.3, 0, .76), 1.0, 7, '#cdd6ff')
    c = camera((.02, -1.2, 1.5), (.14, .1, .86), 34, (.33, -.13, .78), 6)
    c.data.shift_x = -.125
    setup(int(a[0]), int(a[1]), int(a[2]), exposure=.22)
    render(a[3])
