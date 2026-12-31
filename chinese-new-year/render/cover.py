"""The first picture: the street at dusk, the gate with the greeting, the dragon."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *


def street(lit=.9, n=5, lamp=.95, seed=4, pt=9):
    paving((0, 14, 0), 70)
    walls = ['#e9dcc4', '#d9c7a6', '#c9d2c6', '#e6cdb4']
    for sd in (-1, 1):
        y = -4.6
        for i in range(n):
            w = [5.2, 4.6, 5.6, 5.0][(i + (sd > 0)) % 4]
            house(w, 4, 2.9 + .25 * (i % 2), 2.4 + .2 * ((i + 1) % 2), (sd * 5.6, y + w / 2, 0), -sd * pi / 2, lit, i, walls[(i + (sd > 0) * 2) % 4])
            y += w + 1.1
    big = lantern(.42, lamp)
    small = lantern(.3, lamp)
    random.seed(seed)
    for i, y in enumerate((10, 12.8, 15.6)):
        string((-4.5, y, 4.7 + .1 * i), (4.5, y + .5, 4.8 + .1 * i), .85, small, 6, 1, 0)
        for x in (-2.4, 0, 2.4):
            point((x, y, 3.8), pt, '#ff9a4a', .3)
    for sd in (-1, 1):
        for i in range(8):
            q = -.5 + i * 2.9
            inst(big, (sd * 4.75, q, 2.95), (0, 0, i), .92)
            point((sd * 4.5, q, 2.4), pt * .8, '#ff8a3c', .3)
    for b in (big, small):
        b.location = (0, 0, -60)


def dragon(phase=0.0, detail=1.0, headloc=(2.35, 1.3, 2.3), st=None, lid=0.0):
    p = phase * 2 * pi
    bob = .07 * math.sin(p)
    loc = (headloc[0], headloc[1], headloc[2] + bob)
    rot = (.05 + .035 * math.sin(p + .6), .05 * math.sin(p + 1.2), -.42 + .05 * math.sin(p + .3))
    H = head(loc, rot, 1.0, jaw=.34 + .11 * math.sin(p + 2.0), look=(-.2, .0), detail=detail, sway=math.sin(p + .8), step_=st, lid=lid)
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    a, b = M @ Vector((0, .35, .3)), M @ Vector((0, 1.7, .35))
    w = lambda k: .16 * math.sin(p - k * 1.05)
    body([tuple(a), tuple(b), (3.5, 4.8, 3.5 + w(1) * .5), (3.3, 7.6, 5.6), (1.0, 9.6, 7.5), (-1.7, 9.8, 7.4), (-3.6, 8.6, 6.0), (-4.0, 7.0, 5.4), (-3.2, 5.8, 6.0), (-2.2, 5.6, 6.9)], .8, detail=detail, m=900)


def lights():
    goldworld()
    sun((.45, .75, -.35), 1.6, '#ffd9a0', 8)
    area((-3.2, -4.2, 5.2), (2.0, 1.4, 2.2), 2.6, 520, '#ffd9ae')      # key on the head
    area((6.0, -1.6, 2.4), (2.2, 1.4, 2.0), 2.0, 230, '#ff8f52')       # warm from the side
    area((2.8, 5.0, 7.2), (2.0, 1.6, 2.8), 2.4, 460, '#fff0c8')        # rim


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])
    phase = float(a[5]) if len(a) > 5 else 0
    t = time.time()
    reset(2)
    street()
    gate((0, 18.5, 0), 0, scale=1.12)
    cloud((-13, 58, 25), 2.6)
    cloud((9, 60, 30), 3.0, -1)
    cloud((27, 58, 22), 2.2)
    cloud((-27, 60, 33), 2.3, -1)
    scraps()
    # ONLY=bg: the street without the dragon (its shadow stays); ONLY=dragon: the dragon alone, it moves on the page
    only = os.environ.get('ONLY')
    old = set(bpy.data.objects)
    dragon(phase, float(os.environ.get('DET', '1')), lid=float(os.environ.get('LID', '0')))
    if only:
        for o in bpy.data.objects:
            if (o in old) == (only == 'dragon'):
                o.visible_camera = False
    lights()
    camera((-.6, -7.6, 1.7), (-.45, 6, 2.9), 27, focus=(2.2, .2, 2.4), fstop=2.4, shift=(-.045, 0))
    setup(w, h, spp, .15)
    s = bpy.context.scene
    if os.environ.get('VT'):
        s.view_settings.look = 'None'
        s.view_settings.view_transform = os.environ['VT']
        s.view_settings.exposure = float(os.environ.get('EXP', '0'))
    if os.environ.get('CROP'):
        x0, x1, y0, y1 = [float(v) for v in os.environ['CROP'].split(',')]
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    print('build', time.time() - t)
    render(out, alpha=True)
    print('all', time.time() - t)
