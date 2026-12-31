"""Paragraph 4: everybody together - one long feast in the street under the fireworks."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *
from cover import street
from table import plate, vase, fish, steamer, dumpling, oranges, tea, setting, burst, emis


def tableset(seed):
    """One laid table with stools, joined into a single mesh."""
    random.seed(seed)
    before = set(bpy.data.objects)
    rw = wood('rosew', '#8a3f2a', '#5f2618', coat=.5)
    Z = .78
    cloth = mat('tcloth', '#b3231f', .7, sheen=.4, bump=.06, bscale=80)
    lathe('tc', [(0, Z), (.9, Z), (.93, Z - .01), (.95, Z - .1), (.97, Z - .34)], (0, 0, 0), cloth, 120, cap=False, wob=lambda a, t: 1 + .035 * math.sin(a * 14) * max(0, t * 2 - 1))
    tube('hem', [(.955 * math.cos(a), .955 * math.sin(a), Z - .33) for a in np.linspace(0, 2 * pi, 40)[:-1]], .012, mat('goldpaint', '#e8b64a', .4, .5), cyclic=True, res=2)
    lathe('leg', [(.5, 0), (.5, .05), (.1, .12), (.1, Z)], (0, 0, 0), rw, 32)
    fish((-.12, .28, Z), random.uniform(-.4, .4), .62)
    dm = dumpling()
    steamer((.36, -.05, Z), dm, .62, 2)
    steamer((-.42, -.12, Z), dm, .55, 1)
    bpy.data.objects.remove(dm, do_unlink=True)
    oranges((.05, -.32, Z), .62)
    tea((.3, .42, Z), .55)
    for k in range(8):
        a = 2 * pi * k / 8 + .2
        E = setting((.76 * math.cos(a), .76 * math.sin(a), Z), a + pi / 2)
        E.scale = (.62,) * 3
        x, y = 1.32 * math.cos(a), 1.32 * math.sin(a)
        lathe('st', [(.0, .42), (.17, .42), (.19, .45), (.17, .48), (0, .48)], (x, y, 0), rw, 28)
        sphere('cu', 1, (x, y, .49), mat('cush', '#d79a34', .6, sheen=.5, bump=.1, bscale=60), (.165, .165, .035), seg=24)
        for j in range(4):
            b = a + pi / 4 + j * pi / 2
            tube('sl', [(x + .13 * math.cos(b), y + .13 * math.sin(b), .43), (x + .16 * math.cos(b), y + .16 * math.sin(b), 0)], .02, rw, res=2)
    bpy.context.view_layer.update()
    new = [o for o in bpy.data.objects if o not in before]
    r = join([o for o in new if o.type in ('MESH', 'CURVE', 'FONT')], 'tableset')
    for o in new:
        try:
            if o.type == 'EMPTY':
                bpy.data.objects.remove(o, do_unlink=True)
        except ReferenceError:
            pass
    return r


def scene():
    street(lit=1.2, lamp=1.0, pt=16)
    gate((0, 18.5, 0), 0, scale=1.12)
    mountains(layers=(('#5a4a86', 13, 0), ('#46407a', 9, 10), ('#37346a', 6, 22)))
    A = [tableset(1), tableset(2)]
    for o in A:
        o.location = (0, 0, -60)
    k = 0
    for y in (-2.3, .6, 3.6, 6.6, 9.6, 12.6):
        for x in (-1.65, 1.65):
            inst(A[k % 2], (x + .12 * math.sin(k * 2.3), y + (.9 if x > 0 else 0) + .1 * math.cos(k), 0), (0, 0, k * .7), 1.0)
            point((x, y + .4, 3.0), 34, '#ffc48a', .3)
            k += 1
    sm = lantern(.3, 1.0, tag='f')
    sm.location = (0, 0, -60)
    for i, y in enumerate((1.4, 4.6, 7.8)):
        string((-4.5, y, 5.2), (4.5, y + .5, 5.2), .8, sm, 7, 1.0)
    # the whole sky in fireworks
    for i, (p, R, c, n) in enumerate((((8.5, 62, 30), 8.5, ['#ff9a1f', '#ff3a22'], 210), ((-7, 64, 25), 6.5, ['#35b4ff', '#ffd45e'], 170), ((22, 60, 24.5), 6.0, ['#ff4a94', '#ffc02e'], 170), ((-15, 58, 32), 5.0, ['#7ee07a', '#ffe28a'], 150), ((18.5, 64, 36), 4.6, ['#b48aff', '#ffd45e'], 150))):
        burst(p, R, c, i + 3, n, s=2.4)


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    t = time.time()
    reset(3)
    scene()
    world([(-1, '#4a3a58'), (-.02, '#c9808e'), (.1, '#9a68a6'), (.3, '#54509a'), (.6, '#2f3d80'), (1, '#1d2a5e')], .75)
    area((-2.6, -5.6, 6.0), (.6, 1, .8), 3, 420, '#ffe0bc')
    area((1, 58, 40), (0, 6, 0), 20, 9000, '#ffb0a0')
    camera((-1.6, -8.2, 4.3), (-.75, 4, 3.35), 27, focus=(.8, 0, 1), fstop=4, shift=(-.05, 0))
    setup(w, h, spp, .3)
    print('build', time.time() - t)
    render(out)
    print('all', time.time() - t)
