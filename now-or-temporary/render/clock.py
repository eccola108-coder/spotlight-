"""The clock of the cover and of the last page, and its five gears.
python clock.py OUT bg|gears|hands [--w ..]  Units: the dial has radius 1; camera looks along +y."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

MOD = .03324      # tooth module: pitch radius = teeth * MOD / 2
TEETH = [20, 13, 16, 11, 14]
COLS = ['#d9a24e', '#c98368', '#8fae9c', '#d9b98a', '#7f9fb8']
CENTRES = [(-.1810, .3099), (-.4313, -.1819), (-.0104, -.4237), (.4200, -.2853), (.4399, .1331)]  # each gear touches the next


def centres():
    return CENTRES, [t * MOD / 2 for t in TEETH]


def gear_outline(z, m):
    r = z * m / 2
    ra, rf = r + m * .92, r - m * 1.12
    pts = []
    for i in range(z):
        a = 2 * pi * i / z
        p = 2 * pi / z
        for f, rr in ((-.29, rf), (-.235, r - m * .35), (-.13, ra - m * .12), (-.095, ra), (.095, ra), (.13, ra - m * .12), (.235, r - m * .35), (.29, rf)):
            pts.append((rr * math.cos(a + f * p), rr * math.sin(a + f * p)))
    return pts, rf

def gear(i, loc=(0, 0, 0), parent=None):
    z = TEETH[i]
    r = z * MOD / 2
    out, rf = gear_outline(z, MOD)
    e = empty(loc, parent=parent)
    met = mat(COLS[i], .34, .55, coat=.25, bump=.05, bscale=90)
    dk = mat(shade(COLS[i], .8), .4, .55, coat=.2)
    # rim with teeth, as a plate with a round opening
    cu = bpy.data.curves.new('g', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .016; cu.bevel_depth = .0045; cu.bevel_resolution = 3
    def ring(pts):
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
        s.use_cyclic_u = True
    ring(out)
    n = 5 if z > 15 else 4
    hub, r1 = r * .24, rf * .80
    sw = r * .085
    for k in range(n):       # openings between the spokes
        a0, a1 = 2 * pi * k / n, 2 * pi * (k + 1) / n
        g1, g0 = sw / r1, min(.45 * pi / n, sw / (hub * 1.25))
        seg = [(r1 * math.cos(a), r1 * math.sin(a)) for a in [a0 + g1 + (a1 - a0 - 2 * g1) * t / 14 for t in range(15)]]
        seg += [(hub * 1.25 * math.cos(a), hub * 1.25 * math.sin(a)) for a in [a1 - g0 - (a1 - a0 - 2 * g0) * t / 8 for t in range(9)]]
        ring(seg)
    cu.materials.append(met)
    o = bpy.data.objects.new('gear', cu); link(o); o.parent = e; o.rotation_euler = (pi / 2, 0, 0)
    for r0, rr, y in ((r1 * 1.03, r1 * 1.11, -.018), (hub * .72, hub * 1.04, -.018)):
        lathe([(r0, 0), (r0, .008), (rr, .008), (rr, 0)], (0, y, 0), dk, rot=(pi / 2, 0, 0), parent=e, seg=96)
    lathe([(0, 0), (hub * .5, 0), (hub * .46, .018), (0, .022)], (0, -.018, 0), mat('#f0d9a4', .25, .7, coat=.4), rot=(pi / 2, 0, 0), parent=e)
    return e

def lights(k=1.0):
    sky('#dfe6ee', '#f2e6d6', .6, '#f4ece2', .55 * k)
    area((-3.2, -4.5, 4.2), (0, 0, 0), 2.6, 330 * k, '#ffe6c4')
    area((3.5, -4.5, .5), (0, 0, 0), 3.5, 70 * k, '#cfe0f4')

def dial_body():
    wal = wood('#7a4f33', '#a8764e', .7, .35, 'X', .5)
    brass = mat('#d2a862', .28, .8, coat=.2)
    # round case
    lathe([(0, -.3), (1.30, -.3), (1.34, -.1), (1.34, .12), (1.30, .2), (1.20, .235), (1.12, .2), (1.10, .05), (1.1, 0)], m=wal, rot=(pi / 2, 0, 0), seg=160)
    lathe([(1.10, .1), (1.12, .215), (1.075, .225), (1.055, .15), (1.05, .05)], m=brass, rot=(pi / 2, 0, 0), seg=160)
    # dial ring of ivory, open in the middle
    lathe([(.765, .02), (.765, .085), (.775, .095), (1.06, .095), (1.06, .02)], m=mat('#f7f0e1', .5, coat=.3), rot=(pi / 2, 0, 0), seg=160)
    lathe([(.742, .02), (.742, .105), (.752, .112), (.77, .105), (.775, .09)], m=brass, rot=(pi / 2, 0, 0), seg=160)
    lathe([(0, 0), (.77, 0)], (0, .05, 0), mat('#35465a', .55, .1, bump=.1, bscale=50), rot=(pi / 2, 0, 0), seg=160)
    ink = mat('#3d3552', .5)
    for i in range(60):
        a = i * pi / 30
        big = i % 5 == 0
        L = .05 if big else .026
        R = 1.022 - L / 2
        box((.014 if big else .006, .004, L), (math.sin(a) * R, -.096, math.cos(a) * R), ink, .001, (0, a, 0))
    for h in range(1, 13):
        a = h * pi / 6
        text(str(h), .165, (math.sin(a) * .875, -.096, math.cos(a) * .875), ink, depth=.003, weight=800)

def bg():
    wall = mat('#8fa9a6', .92, bump=.12, bscale=40)
    box((30, .2, 20), (0, 1.0, 0), wall, 0)
    shelf = wood('#8a5f3e', '#b98a5f', .35, .4, 'X', .3)
    box((30, 2.2, .16), (0, .2, -1.52), shelf, .03)
    dial_body()
    for s in (-1, 1):       # feet of the clock
        loft([(s * .72, 0, -1.44, .20, .24), (s * .70, 0, -1.34, .17, .22), (s * .62, 0, -1.10, .13, .18)], wood('#7a4f33', '#a8764e', .7, .35, 'X', .5), sub=1, power=4)
    brass = mat('#d2a862', .28, .8, coat=.2)
    lathe([(.05, 0), (.05, .1), (.02, .13), (0, .13)], (0, 0, 1.32), brass)
    lathe([(.085, 0), (.115, 0), (.115, .03), (.085, .03)], (0, -.015, 1.55), brass, rot=(pi / 2, 0, 0))
    P, R = centres()
    for i, (x, z) in enumerate(P):       # empty axles
        lathe([(0, 0), (.045, 0), (.045, .014), (.022, .018), (.018, .05), (0, .054)], (x, .05, z), brass, rot=(pi / 2, 0, 0))
    # things on the shelf
    x = 1.72
    for c, h, t in (('#c8685a', 1.02, .17), ('#e0b860', .9, .14), ('#4f7f94', 1.1, .2), ('#9db58a', .86, .13), ('#b58fa8', .98, .16)):
        box((t, .7, h), (x + t / 2, .3, -1.44 + h / 2), mat(c, .7, bump=.2, bscale=300), .02)
        box((t * .6, .004, .06), (x + t / 2, -.052, -1.44 + h * .8), mat('#f4e8cc', .7), .002)
        x += t + .012
    plant_big((-2.0, .2, -1.44))
    # a small heap of papers? no: only an hourglass
    hourglass((3.1, .1, -1.44))
    camera((-1.45, -9.0, .35), (-1.45, 0, .05), 52, shift=(0, 0))
    lights()
    # the light of a window on the wall
    l = bpy.data.lights.new('gobo', 'SUN'); l.energy = 2.6; l.angle = .02; l.color = srgb('#ffd9a4')
    o = bpy.data.objects.new('gobo', l); link(o)
    d = Vector((-.55, -1, .55)).normalized(); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    f = mat('#ffffff', 1)
    e = empty(Vector((-1.6, .9, .55)) + d * 12)
    e.rotation_euler = d.to_track_quat('Y', 'Z').to_euler()
    W, H, b = 3.0, 3.0, .16
    parts = [((40, .05, 40), (0, 0, H / 2 + 20)), ((40, .05, 40), (0, 0, -H / 2 - 20)), ((20, .05, H), (-W / 2 - 10, 0, 0)), ((20, .05, H), (W / 2 + 10, 0, 0)), ((b, .05, H), (0, 0, 0)), ((W, .05, b), (0, 0, .35))]
    for s, c in parts:
        q = box(s, c, f, 0, parent=e); q.visible_camera = False; q.visible_diffuse = q.visible_glossy = False

def plant_big(loc):
    e = empty(loc, scale=4.0)
    lathe([(0, 0), (.06, 0), (.085, .12), (.09, .123), (.09, .145), (.078, .145), (.075, .12), (0, .12)], m=mat('#c98a6a', .8), parent=e)
    rnd = random.Random(5)
    g = [mat('#5c8a58', .5), mat('#77a066', .5), mat('#4a774c', .5)]
    for i in range(20):
        a = i * 2.4; L = rnd.uniform(.16, .3)
        def f(u, v, a=a, L=L):
            w = math.sin(pi * min(1, v * 1.02)) ** .7 * .026
            r = .015 + L * .55 * v ** 1.3; z = .12 + L * (1.4 * v - .62 * v * v); s = (u - .5) * 2 * w
            return (math.cos(a) * r - math.sin(a) * s, math.sin(a) * r * .8 + math.cos(a) * s, z - abs(u - .5) * .01)
        grid(1, 1, 4, 10, f, g[i % 3], parent=e, thick=.0012, sub=1)

def hourglass(loc):
    e = empty(loc)
    w = wood('#8a5f3e', '#b98a5f', 1, .4, 'X', .3)
    for z in (0, .86): lathe([(0, 0), (.24, 0), (.26, .03), (.24, .06), (0, .06)], (0, 0, z), w, parent=e)
    for i in range(3):
        a = i * 2.09 + .5; tube([(.2 * math.cos(a), .2 * math.sin(a), .05), (.2 * math.cos(a), .2 * math.sin(a), .87)], .016, w, parent=e, smooth=False)
    gl = mat('#eef6f8', .03, trans=1, alpha=1)
    prof = [(.15 * (1 if t < .0 else 1) * (abs(math.cos(pi * t)) ** .8) + .016, .07 + .78 * t) for t in [i / 30 for i in range(31)]]
    lathe(prof, m=gl, parent=e, seg=64)
    sd = mat('#e0b060', .9)
    lathe([(0, 0), (.145, 0), (.13, .07), (.05, .17), (0, .19)], (0, 0, .075), sd, parent=e)
    lathe([(0, 0), (.02, .01), (.09, .1), (.0, .12)], (0, 0, .48), sd, parent=e)

if __name__ == '__main__':
    args = sys.argv[1:]
    w = int(args[args.index('--w') + 1]) if '--w' in args else 1920
    s = int(args[args.index('--s') + 1]) if '--s' in args else 96
    out, what = args[0], args[1]
    reset()
    if what == 'bg':
        bg(); render(out + '/clock-bg.png', w, w * 2 // 3, s)
    if what == 'gears':
        P, R = centres()
        for i in range(5):
            reset(); gear(i); lights()
            S = 2 * (R[i] + MOD) * 1.04
            camera((0, -9, 0), (0, 0, 0), 50, ortho=S)
            px = round(w * S / 2)
            render(f'{out}/gear-{i}.png', px, px, s, film=True)
    if what == 'info':       # where the gears and the hands stand in the picture (fractions of its width and height)
        import json
        from bpy_extras.object_utils import world_to_camera_view as wc
        bg()
        sc = bpy.context.scene
        sc.render.resolution_x, sc.render.resolution_y = 1800, 1200
        bpy.context.view_layer.update()
        P, R = centres()
        f = lambda x, z, y=-.02: [round(v, 5) for v in (lambda q: (q.x, 1 - q.y))(wc(sc, sc.camera, Vector((x, y, z))))]
        o, one = f(0, 0, -.1), f(1, 0, -.1)
        g0, g1 = f(0, 0), f(1, 0)
        print('INFO ' + json.dumps(dict(mod=MOD, teeth=TEETH, centres=CENTRES, at=[f(*p) for p in P], unit=round(g1[0] - g0[0], 5), box=[round(2 * (r + MOD) * 1.04, 5) for r in R], dial=o, dialunit=round(one[0] - o[0], 5))))
