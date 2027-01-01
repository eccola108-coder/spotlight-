"""The toy theatre of exercise 4: the arch, the curtain and ten little plays. Each play: build() once, then frame(t) for t in 0..1.
For every sentence there are two plays: what the sentence says, and the same people not doing it (…_no)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../name-the-tense/render'))
from people import *
import toy
from worlds import put, wpt, rpt, look, win, bell, Group

FONT7 = None                                              # set by shoot.py
OW, OH, YF, YB = 1.72, 2.12, -1.35, 1.22                  # half width and height of the opening, its front, the painted back wall
CAM = dict(span=5.2, target=(0, 0, 1.135), elev=5.5)
ASPECT = 1.45
NAVY, GOLD, RED, CREAM = '#36457f', '#e2ab42', '#b5383d', '#fbf3e3'

toy.LOOK.update(
    me=dict(toy.LOOK['boy'], hair='#3a2620', top='#3f8f76', bottom='#4a5378', shoe='#d9543f'),
    sleepy=dict(toy.LOOK['boy'], hair='#5b3826', top='#6f9fd0', stripe='#f4f7fb', bottom='#6f9fd0', shoe='#e9a0a6', sole='#f8f1e4'),
    guitar=dict(toy.LOOK['tim'], hair='#3a2620', top='#d9634e', stripe='#f7ead2', bottom='#35426b'),
    drum=dict(toy.LOOK['dad'], hair='#6b4428', top='#e0a33a', stripe='#f7ead2', bottom='#4a5378'),
    clown1=dict(toy.LOOK['boy'], hair='#e2813a', top='#f0c34c', stripe='#d9543f', bottom='#3f7fb5', shoe='#d9543f'),
    clown2=dict(toy.LOOK['boy'], hair='#4f9f6a', top='#7d6bb8', stripe='#f7ead2', bottom='#e0763f', shoe='#3f6fb0'),
)
MARY = dict(hair='#7d4023', top='#d9634e', bottom='#3c5a92', shoe='#f0b53f')
LILY = dict(hair='#d99a3d', top='#d95f78', bottom='#7d6bb8', shoe='#d9543f')
HORN = dict(hair='#8a4526', top='#3f8f86', stripe='#f7ead2', bottom='#8d4f86', shoe='#d9634e')
flat = lambda c: paint(c, rough=.85, coat=0)


# ───────────────────────── the theatre itself ─────────────────────────
def sheet_(pts, depth, mat, bev=.012, name='cut'):
    """A flat shape (x, z) cut out of wood."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(bm, name, mat, smooth=False)
    if bev:
        md = o.modifiers.new('b', 'BEVEL')
        md.width, md.segments, md.limit_method = bev, 3, 'ANGLE'
    return o


def arch():
    """Posts, beam, crest, a swagged valance, the edge of the stage with its lamps."""
    navy, gold, cream = paint(NAVY), paint(GOLD, rough=.26), paint(CREAM)
    w = plank('#dca873', '#bd8450', 3)
    y = YF
    for sg in (-1, 1):
        x = sg * (OW + .17)
        at(rbox(.34, .30, OH + .34, .03, navy), (x, y, OH / 2 + .10))
        at(rbox(.20, .05, OH - .34, .035, cream), (x, y - .145, OH / 2 - .02))
        at(rbox(.13, .05, OH - .42, .03, paint('#8fb0d4')), (x, y - .160, OH / 2 - .02))
        for z in (.10, OH - .06):
            at(rbox(.42, .38, .10, .035, gold), (x, y, z))
        at(rbox(.46, .42, .13, .03, navy), (x, y, -.005))
        for z in (.62, 1.0, 1.38):                          # a column of small stars
            at(star(.046, .03, gold), (x, y - .20, z))
    at(rbox(2 * OW + .84, .34, .25, .035, navy), (0, y, OH + .225))
    for z in (.110, .345):
        at(rbox(2 * OW + .92, .40, .055, .022, gold), (0, y, OH + z))
    for i in range(15):                                     # the lamps of the beam
        x = -OW - .10 + i * (2 * OW + .20) / 14
        at(cyl(.052, .03, gold, bev=.01, seg=32), (x, y - .165, OH + .227), (pi / 2, 0, 0))
        at(ellipsoid(.040, .040, .040, paint('#fff1c4', rough=.3, emit=1.6), seg=24), (x, y - .205, OH + .227))
    # the crest: a wave with a medal
    pts = [(-1.18, 0)] + [(1.18 * (i / 40 * 2 - 1), .04 + .25 * (cos((i / 40 * 2 - 1) * pi) * .5 + .5) ** 1.3) for i in range(41)] + [(1.18, 0)]
    at(sheet_(pts, .16, navy, .016), (0, y - .08, OH + .35))
    at(tube([(a, 0, b + .012) for a, b in pts[1:-1][::4]], .024, gold), (0, y - .10, OH + .35))
    at(cyl(.185, .08, gold, bev=.03), (0, y - .07, OH + .445), (pi / 2, 0, 0))
    at(cyl(.145, .09, paint(RED), bev=.02), (0, y - .09, OH + .445), (pi / 2, 0, 0))
    at(star(.108, .05, paint('#fff6dd', rough=.3)), (0, y - .20, OH + .445))
    for sg in (-1, 1):
        at(ellipsoid(.062, .062, .062, gold), (sg * 1.24, y, OH + .425))
        at(ellipsoid(.085, .085, .085, gold), (sg * (OW + .19), y, OH + .445))
    # five swags of red velvet with a golden fringe
    n, W = 5, 2 * OW / 5
    for i in range(n):
        x0 = -OW + i * W
        bm, g, S, T = bmesh.new(), [], 36, 14
        for a in range(S + 1):
            u = a / S
            dip = sin(pi * u) ** .8
            g.append([bm.verts.new((x0 + u * W, -.05 - .040 * sin(pi * u) - .016 * sin(v / T * 5 * pi) * sin(pi * u) ** .5, OH + .10 - (v / T) * (.10 + .12 * dip))) for v in range(T + 1)])
        for a in range(S):
            for v in range(T):
                bm.faces.new((g[a][v], g[a + 1][v], g[a + 1][v + 1], g[a][v + 1]))
        o = from_bm(bm, 'swag', velvet())
        o.modifiers.new('s', 'SOLIDIFY').thickness = .02
        at(o, (0, y + .02, 0))
        at(tube([(x0 + u / 12 * W, -.05 - .040 * sin(pi * u / 12), OH + .10 - .10 - .12 * sin(pi * u / 12) ** .8) for u in range(13)], .020, gold), (0, y + .01, 0))
        for k in range(17):
            u = (k + .5) / 17
            at(capsule(.008, .0105, .032, gold), (x0 + u * W, y - .04 - .040 * sin(pi * u), OH + .10 - .113 - .12 * sin(pi * u) ** .8), (pi, 0, 0))
    for i in range(1, n):
        x0 = -OW + i * W
        at(ellipsoid(.034, .034, .040, gold, seg=24), (x0, y - .055, OH - .005))
        at(lathe([(.012, 0), (.022, -.02), (.032, -.095), (.028, -.105), (0, -.105)], gold, seg=24), (x0, y - .055, OH - .03))
    # the edge of the stage
    at(rbox(2 * OW + .98, .46, .27, .04, navy), (0, y, -.135 - .03))
    at(rbox(.055, .52, 2 * OW + 1.04, .022, w), (0, y, -.005), (0, pi / 2, 0))
    at(rbox(2 * OW + .50, .05, .035, .012, gold), (0, y - .222, -.235))
    for i in range(7):
        x = (i - 3) * .52
        at(lathe([(0, -.005), (.085, 0), (.080, .030), (.050, .072), (0, .085)], gold, seg=32, sy=.7), (x, y - .225, -.155), (rad(8), 0, 0))
        at(ellipsoid(.050, .030, .036, paint('#fff1c4', rough=.3, emit=1.5), seg=24), (x, y - .270, -.120))


def star(r, d, mat):
    pts = [(sin(i * pi / 5) * (r if i % 2 == 0 else r * .47), cos(i * pi / 5) * (r if i % 2 == 0 else r * .47)) for i in range(10)]
    o = sheet_(pts, d, mat, min(.010, r * .12, d * .35), 'star')
    return o


def velvet(c=RED):
    k = ('velvet', c)
    if k in toy.MATS:
        return toy.MATS[k]
    m, t, p = toy._principled('velvet')
    p.inputs['Base Color'].default_value = (*hexlin(c), 1)
    p.inputs['Roughness'].default_value = .72
    p.inputs['Sheen Weight'].default_value = .55
    p.inputs['Sheen Roughness'].default_value = .35
    p.inputs['Sheen Tint'].default_value = (*hexlin('#f2a08e'), 1)
    m['lum'] = .1
    toy.MATS[k] = m
    return m


class curtain:
    """0 open … 1 shut. The hem follows a little later than the rings at the top."""
    N = 14

    def build(s):
        s.h = []
        for sg in (-1, 1):
            bm, nx, nz = bmesh.new(), 220, 26
            g = [[bm.verts.new((i, 0, j)) for j in range(nz + 1)] for i in range(nx + 1)]
            for i in range(nx):
                for j in range(nz):
                    f = bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
                    f.material_index = 1 if j == 1 else 0
            o = from_bm(bm, 'curtain', velvet())
            o.data.materials.append(paint(GOLD, rough=.35))
            o.modifiers.new('s', 'SOLIDIFY').thickness = .012
            s.h.append((sg, o, nx, nz))

    def frame(s, t):
        L = 2.55                                           # the cloth is longer than it is wide: the rest lies in folds
        for sg, o, nx, nz in s.h:
            k = 0
            for i in range(nx + 1):
                u = i / nx
                for j in range(nz + 1):
                    v = j / nz
                    e = ease((t * 1.16 - .16 * (1 - v)) / 1.0) if 0 < t < 1 else t
                    wd = lerp(.40, OW + .16, e)
                    A = lerp(.085, .062, e) * (.55 + .45 * (1 - v)) * (1 + .15 * sin(u * 9 + 2))
                    a = u * 9 * TAU + .5 * sin(u * 5 + sg) + .25 * sin(v * 3 + u * 7)
                    x = OW + .15 - wd * (u + .012 * sin(2 * a))
                    swing = .07 * sin(pi * min(1, max(0, t))) * (1 - v) * u
                    o.data.vertices[k].co = (sg * (x + swing), YF + .22 + A * sin(a) + .02 * sin(u * 4), .015 + v * (OH + .10))
                    k += 1
            o.data.update()


def plank(a, b, seed):
    """Straight, quiet grain along the board (its own Z)."""
    k = ('plank', a, b, seed)
    if k in toy.MATS:
        return toy.MATS[k]
    m, t, p = toy._principled('plank')
    N, L = t.nodes, t.links
    co, mp, nz, ra = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping'), N.new('ShaderNodeTexNoise'), N.new('ShaderNodeValToRGB')
    mp.inputs['Scale'].default_value = (11, 11, .55)
    mp.inputs['Location'].default_value = (seed * 3.7, seed * 1.9, seed * 2.3)
    nz.inputs['Scale'].default_value, nz.inputs['Detail'].default_value = 2.2, 3
    ra.color_ramp.elements[0].position, ra.color_ramp.elements[1].position = .30, .72
    ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (*hexlin(b), 1), (*hexlin(a), 1)
    L.new(co.outputs['Object'], mp.inputs[0])
    L.new(mp.outputs[0], nz.inputs[0])
    L.new(nz.outputs[0], ra.inputs[0])
    L.new(ra.outputs[0], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .46
    p.inputs['Coat Weight'].default_value = .25
    m['lum'] = .4
    toy.MATS[k] = m
    return m


def room(wall, floor=('#dca873', '#c0864f'), skirt=None):
    """Boards, the painted wall at the back, the wings."""
    r = random.Random(8)
    for i in range(13):
        a = plank(*floor, i % 5)
        at(rbox(.372, .06, YB - YF + .1, .010, a), ((i - 6) * .375, (YB + YF) / 2, -.03), (pi / 2, 0, 0))
    at(rbox(5.4, .05, 3.0, .01, flat(wall)), (0, YB + .03, 1.45))
    for sg in (-1, 1):
        at(rbox(.05, YB - YF - .3, 3.0, .01, flat(wall)), (sg * 2.38, (YB + YF) / 2 + .2, 1.45))
    if skirt:
        at(rbox(5.2, .03, .16, .012, paint(skirt)), (0, YB - .005, .08))


def cut(pts, col, y, z=0, x=0, d=.03, bev=.010):
    """A piece of painted scenery."""
    return at(sheet_([(a + x, b + z) for a, b in pts], d, flat(col), bev), (0, y, 0))


def disc(r, col, loc, d=.03, sy=1):
    o = cyl(r, d, flat(col), bev=.008, seg=64, sy=sy)
    return at(o, loc, (pi / 2, 0, 0))


# ───────────────────────── things to hold ─────────────────────────
def guitar():
    """Origin in the middle of the body, the neck along +X, the strings towards -Y."""
    G, body, dark = Group(), paint('#e09a3e', rough=.22, coat=.8), paint('#5b3320', rough=.4)
    a = at(cyl(.185, .10, body, bev=.03), (-.07, .05, 0), (pi / 2, 0, 0))
    b = at(cyl(.140, .10, body, bev=.03), (.135, .05, 0), (pi / 2, 0, 0))
    G.add(merge([a, b], body, voxel=.009, smooth_it=8))
    G.add(cyl(.062, .012, dark, bev=.004), (.065, -.048, 0), (pi / 2, 0, 0))
    G.add(tube([(cos(q) * .070, 0, sin(q) * .070) for q in [i * TAU / 20 for i in range(20)]], .006, paint(CREAM), cyclic=True), (.065, -.056, 0))
    G.add(rbox(.035, .025, .13, .008, dark), (-.135, -.058, 0))
    G.add(rbox(.46, .032, .050, .010, dark), (.40, -.062, 0))
    for i in range(5):
        G.add(rbox(.007, .010, .050, .002, paint(GOLD)), (.28 + i * .07, -.080, 0))
    G.add(rbox(.12, .035, .078, .012, body), (.68, -.055, 0))
    for i in range(3):
        for z in (-1, 1):
            G.add(ellipsoid(.013, .013, .016, paint(CREAM), seg=12), (.645 + i * .035, -.055, z * .050))
    for z in (-.014, 0, .014):
        G.add(tube([(-.13, 0, z), (.68, 0, z)], .0022, paint('#fffaf0', rough=.2), smooth=False), (0, -.086, 0))
    return G


def trumpet():
    """The mouthpiece at the origin, the bell along -Y."""
    G, g = Group(), paint('#e6b13c', rough=.18, coat=.8)
    G.add(tube([(0, 0, 0), (0, -.46, 0)], .014, g, smooth=False))
    G.add(lathe([(.010, 0), (.022, .012), (.026, .030), (.014, .05)], g, seg=24), (0, -.045, 0), (-pi / 2, 0, 0))
    b = lathe(smooth_profile([(.014, 0), (.020, .08), (.036, .15), (.072, .205), (.118, .235)]), g, seg=48)
    b.modifiers.new('s', 'SOLIDIFY').thickness = .008
    G.add(b, (0, -.44, 0), (pi / 2, 0, 0))
    G.add(tube([(0, -.20, 0), (0, -.16, -.045), (0, -.20, -.085), (0, -.40, -.085), (0, -.445, -.045), (0, -.40, 0)], .013, g))
    for i in range(3):
        G.add(cyl(.017, .12, g, bev=.004, seg=24), (0, -.255 - i * .045, -.085))
        G.add(cyl(.015, .012, paint(CREAM), bev=.004, seg=24), (0, -.255 - i * .045, .050))
    return G


def note(c, kind=0):
    """A wooden music note."""
    m, G = paint(c, rough=.3), Group()
    G.add(ellipsoid(.062, .030, .045, m, seg=24), (0, 0, 0), (0, rad(-20), 0))
    G.add(capsule(.012, .012, .20, m), (.050, 0, .01))
    if kind:
        G.add(ellipsoid(.062, .030, .045, m, seg=24), (.17, 0, .03), (0, rad(-20), 0))
        G.add(capsule(.012, .012, .20, m), (.220, 0, .04))
        G.add(rbox(.20, .028, .045, .010, m), (.135, 0, .228), (0, rad(-10), 0))
    else:
        G.add(tube([(.050, 0, .21), (.085, 0, .17), (.115, 0, .13), (.105, 0, .085)], .015, m, radii=[1.2, 1.3, .9, .5]))
    for o, _ in G.items:
        o['fx'] = 1
    return G


def grow(G, loc, k, rot=(0, 0, 0)):
    G.put(M.LocRotScale(V(loc), Euler(rot), V((k,) * 3)))


class play:
    """What every little play has in common."""
    NO = False
    cam = CAM
    N, FPS, MODE, STILL = 20, 10, 'loop', 0
    solo = ()                                              # what throws the shadow on the curtain

    def who(s, *F):
        s.cast = F

    def shadow(s):
        L = [o for f in s.cast for o in f.every()]
        for x in s.solo:
            L += [o for o, _ in x.items] if isinstance(x, Group) else [x]
        return L


# ───────────────────────── 1 The musicians are performing. ─────────────────────────
class band(play):
    N, FPS, STILL = 20, 10, 3
    box = (0.1, 0.06, 0.94, 0.92)      # the part of the stage where something moves (left, top, right, bottom)
    K = .735

    def build(s):
        room('#4f98a2', skirt='#f0c978')
        # a sunrise of rays behind the band, hills of clouds, a string of lamps
        for i in range(11):
            a = rad(8 + 16.4 * i)
            p = [(cos(a - .085) * .5, sin(a - .085) * .5), (cos(a - .085) * 2.9, sin(a - .085) * 2.9), (cos(a + .085) * 2.9, sin(a + .085) * 2.9), (cos(a + .085) * .5, sin(a + .085) * .5)]
            cut(p, '#69b0b2' if i % 2 else '#84c4be', YB - .03, .55)
        disc(.86, '#f4cf83', (0, YB - .04, .62))
        disc(.66, '#f7dda2', (0, YB - .065, .62))
        bulbs = [(-2.1 + .35 * i, 1.94 - .16 * sin(pi * (i % 4) / 4)) for i in range(13)]
        at(tube([(x, 0, z) for x, z in bulbs], .009, paint('#2c4a63')), (0, .95, 0))
        for i, (x, z) in enumerate(bulbs):
            at(ellipsoid(.042, .042, .055, paint(('#ffe3a0', '#f5b39a', '#bfe3d2')[i % 3], rough=.3, emit=.9), seg=24), (x, .95, z - .065))
        at(rbox(1.72, .86, .16, .03, paint('#8d4f6e')), (0, .58, .08))
        at(rbox(1.78, .92, .03, .012, paint(GOLD)), (0, .58, .165))
        # the drums
        red, hoop = paint('#c94a3f'), paint(GOLD, rough=.25)
        D = s.D = Group()
        def drum(r, d, loc, rot, skin='#fff8ea'):
            m = M.LocRotScale(V(loc), Euler(rot), V((1, 1, 1)))
            for o, l in ((cyl(r, d, red, bev=.01), (0, 0, 0)), (cyl(r * 1.05, .035, hoop, bev=.012), (0, 0, d - .030)), (cyl(r * 1.05, .035, hoop, bev=.012), (0, 0, -.004)), (cyl(r * .97, .012, paint(skin, rough=.6), bev=.004), (0, 0, d + .002))):
                q = m @ M.Translation(l)
                D.items.append((o, q))
        drum(.34, .30, (0, .34, .53), (pi / 2, 0, 0))
        D.add(star(.15, .012, paint('#3f6fb0')), (0, .020, .53))
        drum(.155, .15, (-.235, .30, .93), (rad(12), rad(10), 0))
        drum(.155, .15, (.215, .30, .93), (rad(12), rad(-10), 0))
        for x in (-.17, .17):
            D.add(tube([(x * 1.9, .30, .18), (x * 1.4, .34, .34)], .014, hoop, smooth=False))
        D.add(tube([(.66, .44, .18), (.66, .44, 1.20)], .013, hoop, smooth=False))
        for a in (0, 2.1, 4.2):
            D.add(tube([(.66, .44, .36), (.66 + cos(a) * .15, .44 + sin(a) * .15, .185)], .010, hoop, smooth=False))
        s.cym = lathe([(0, .022), (.04, .020), (.05, .008), (.22, -.012), (.22, -.018), (0, -.004)], paint('#efc45a', rough=.15, coat=.9), seg=64)
        D.put(M())
        no = s.NO
        s.g = Adult('guitar', eyes='open' if no else 'happy', mouth='smile' if no else 'open')
        s.d = Adult('drum', eyes='closed' if no else 'open', mouth='small' if no else 'laugh')
        s.h = Adult('mum', **HORN, eyes='open' if no else 'closed', mouth='open' if no else 'small')
        s.G, s.T = guitar(), trumpet()
        s.strap = tube([(0, 0, 0)] * 5, .014, paint('#4a3022'))
        s.sticks = [capsule(.013, .010, .34, wood('#f0d6a6', '#dcb878')) for _ in 'LR']
        s.who(s.g, s.d, s.h)
        s.solo = (s.G, s.T, D, s.cym, *s.sticks)
        if no:
            cup = s.cup = Group()
            cup.add(lathe([(0, 0), (.045, 0), (.056, .03), (.058, .10), (.050, .10), (.048, .03), (0, .012)], paint(CREAM), seg=32))
            cup.add(tube([(.052, 0, .085), (.090, 0, .070), (.085, 0, .035), (.050, 0, .025)], .009, paint(CREAM)))
            cup.add(cyl(.046, .004, paint('#7a4a2c'), bev=.001), (0, 0, .082))
            s.z = [text3d('z', .27 + .03 * i, .045, paint('#ffd98a', emit=.15), bevel=.012, path=FONT7) for i in range(3)]
        else:
            s.notes = [note(c, i % 2) for i, c in enumerate(('#f0c34c', '#f2efe2', '#f3a58f', '#f0c34c', '#f2efe2'))]

    def frame(s, t):
        k, a = s.K, t * TAU
        gl, gy = V((-1.10, -.18, 0)), 14
        hl, hy = V((1.14, -.20, 0)), -34
        dl = V((0, .78, .17))
        if not s.NO:
            b = abs(sin(a * 2))                             # four beats in the loop
            sw = sin(a)
            # the guitar
            gr = M.Translation((-.02, -.245, 1.02 - .02 * b)) @ M.Rotation(rad(-24 + 3 * sw), 4, 'Y')
            st = sin(a * 4)
            hr, hn = gr @ V((.00, -.115, .02 + .085 * st)), gr @ V((.47 - .05 * sin(a * 2), -.085, -.045))
            put(s.g, gl, gy, k, hip=(.03 * sw, 0, -.035 * b), hiprot=(0, rad(3) * sw, 0), chest=(rad(3), rad(-4) * sw, 0), head=(rad(4 - 9 * b), rad(7) * sw, rad(18)),
                hands={'R': hr, 'L': hn}, feet={'L': (.16, -.02, ANK), 'R': (-.15, .02, ANK + .05 * b)}, footpitch=(0, rad(-16) * b), elbow={'L': (.7, .1, -.7), 'R': (-.9, .5, .1)}, palm={'L': (0, .4, 1), 'R': (0, 1, 0)})
            G = M.Translation(gl) @ M.Diagonal((k, k, k, 1)) @ rz(rad(gy)) @ gr
            s.G.put(G)
            # the trumpet follows the mouth
            lift = rad(10 + 12 * win(sin(a) * .5 + .5, .2, .9))
            mz = 1.772 - .03 * b
            put(s.h, hl, hy, k, hip=(0, 0, -.03 * b), chest=(rad(-3) - lift * .25, 0, 0), head=(-lift * .7, 0, 0), elbow={'L': (.8, .1, -.5), 'R': (-.8, .1, -.5)},
                hands={'L': (.035, -.43, mz - .03 + .43 * sin(lift) * .9), 'R': (-.035, -.36, mz - .01 + .36 * sin(lift) * .9)}, feet={'L': (.12, 0, ANK), 'R': (-.12, 0, ANK)}, palm={'L': (-1, 0, .2), 'R': (1, 0, .2)})
            m = s.h.m['hd'] @ V((0, -HEAD_R * .96, -.118))
            s.T.put(M.LocRotScale(m, Euler((-lift, 0, rad(hy))), V((k * 1.12,) * 3)))
            # the drummer
            up = {'L': max(0, sin(a * 2)), 'R': max(0, -sin(a * 2))}
            tip = {'L': V((.235, .34, 1.06)), 'R': V((-.235, .34, 1.06))}
            cy = .25 * sin(a * 8) * (1 - (t * 2 % 1)) * .35
            if t % 1 < .25 or .5 <= t % 1 < .75:
                tip['L'] = V((.56, .44, 1.24))
            hs = {}
            for sd, sg in (('L', 1), ('R', -1)):
                hs[sd] = rpt(dl, 0, k, V((sg * .27, .46, 1.20 + .20 * up[sd])))
            put(s.d, dl, 0, k, hip=(0, 0, .02 * b - .02), chest=(rad(6), rad(4) * sin(a * 2), 0), head=(rad(-2 + 8 * b), rad(6) * sin(a * 2), rad(10) * sw), hands=hs, elbow={'L': (.9, .5, -.3), 'R': (-.9, .5, -.3)})
            for o, (sd, sg) in zip(s.sticks, (('L', 1), ('R', -1))):
                h = s.d.m['hand' + sd] @ V((0, 0, .045))
                o.matrix_world = orient(h, tip[sd].lerp(V((sg * .30, .36, 1.52)), up[sd]))
                o.matrix_world = o.matrix_world @ M.Translation((0, 0, -.05))
            s.cym.matrix_world = M.LocRotScale(V((.66, .44, 1.215)), Euler((rad(10) + cy, rad(-8) - cy, 0)), V((1, 1, 1)))
            for i, n in enumerate(s.notes):
                u = (t + i / 5) % 1
                x0 = (-.95, 1.30, -.60, 1.02, .25)[i]
                grow(n, (x0 + .13 * sin(u * 5 + i) + (.1 if x0 > 0 else -.1) * u, -.10 if i != 4 else .3, 1.30 + .62 * u), .95 * min(1, u / .18, (1 - u) / .2) + .001, (0, rad(14) * sin(u * 6 + i), 0))
        else:
            br = sin(a)
            # the guitar stands on the floor and is leant on; a cup of tea
            lean = M.Translation(gl + V((.44, -.06, .16))) @ rz(rad(gy)) @ M.Rotation(rad(-83), 4, 'Y')
            s.G.put(lean @ M.Diagonal((k, k, k, 1)))
            top = lean @ V((.58, -.05, 0))
            sip = bell(t, .1, .7)
            cu = V((-.20 + .12 * sip, -.34 + .03 * sip, 1.34 + .26 * sip))
            put(s.g, gl, gy, k, hip=(.02, 0, -.005 + .004 * br), chest=(rad(2), rad(5), 0), head=(rad(3 - 5 * sip), rad(-3), rad(6)), hands={'L': rpt(gl, gy, k, top) + V((0, .02, .05)), 'R': cu + V((-.055, .02, .02))},
                feet={'L': (.14, .0, ANK), 'R': (-.14, -.03, ANK)}, elbow={'L': (.9, .3, .2), 'R': (-.8, .3, -.6)}, palm={'R': (1, -.2, 0), 'L': (-.3, -1, 0)})
            s.cup.put(M.LocRotScale(wpt(gl, gy, k, cu + V((0, 0, -.05))), Euler((rad(-26) * sip, 0, rad(gy + 180))), V((k * 1.05,) * 3)))
            # the trumpet hangs down, she talks
            put(s.h, hl, hy, k, chest=(0, rad(-3), 0), hip=(0, 0, .004 * br), head=(rad(2) * sin(a * 2), rad(-5), rad(-24 + 4 * br)), hands={'R': (-.36, -.10, .86), 'L': (.30, -.40, 1.20 + .05 * sin(a * 2))},
                elbow={'L': (.7, .6, -.6), 'R': (-.6, .8, 0)}, palm={'L': (-.5, -.3, 1), 'R': (1, 0, 0)}, feet={'L': (.12, 0, ANK), 'R': (-.12, -.02, ANK)})
            h = s.h.m['handR'] @ V((0, -.02, .05))
            s.T.put(M.LocRotScale(h, Euler((rad(78), 0, rad(hy))), V((k * 1.12,) * 3)) @ M.Translation((0, .26, .04)))
            # the drummer sleeps on his drums
            put(s.d, dl + V((0, .02, 0)), 0, k, hip=(0, .10, -.05), chest=(rad(36) + .012 * br, 0, 0), head=(rad(-3), rad(36), rad(20)),
                hands={'L': rpt(dl, 0, k, V((-.06, .30, 1.13))), 'R': rpt(dl, 0, k, V((.10, .24, 1.145)))}, elbow={'L': (1, -.3, -.1), 'R': (-1, -.3, -.1)}, palm={'L': (0, 0, -1), 'R': (0, 0, -1)})
            s.cym.matrix_world = M.LocRotScale(V((.66, .44, 1.215)), Euler((rad(10), rad(-8), 0)), V((1, 1, 1)))
            for o, sg in zip(s.sticks, (1, -1)):
                o.matrix_world = M.LocRotScale(V((.10 + .10 * sg, -.10 - .07 * sg, .016)), Euler((0, pi / 2, rad(24 * sg + 12))), V((1, 1, 1)))
            for i, o in enumerate(s.z):
                u = (t + i / 3) % 1
                o.matrix_world = M.LocRotScale(V((.16 + .24 * u, .25, 1.50 + .42 * u)), Euler((pi / 2, 0, 0)), V(((.5 + .6 * u) * min(1, u / .15, (1 - u) / .2) + .001,) * 3))


class band_no(band):
    NO, N, FPS, STILL = True, 18, 8, 12
    box = (0.12, 0.1, 0.86, 0.88)


# ───────────────────────── 2 Mary is drinking Cola. ─────────────────────────
def clear(c='#ffffff', a=.16):
    """Thin glass: mostly air, a little shine."""
    k = ('clear', c, a)
    if k in toy.MATS:
        return toy.MATS[k]
    m = bpy.data.materials.new('clear')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    o, x, t, g = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeMixShader'), N.new('ShaderNodeBsdfTransparent'), N.new('ShaderNodeBsdfGlossy')
    g.inputs['Color'].default_value = (*hexlin(c), 1)
    g.inputs['Roughness'].default_value = .08
    f = N.new('ShaderNodeLayerWeight')
    f.inputs['Blend'].default_value = .35
    q = N.new('ShaderNodeMath')
    q.operation = 'MULTIPLY_ADD'
    q.inputs[1].default_value, q.inputs[2].default_value = .42, a
    L.new(f.outputs['Facing'], q.inputs[0])
    L.new(q.outputs[0], x.inputs[0])
    L.new(t.outputs[0], x.inputs[1])
    L.new(g.outputs[0], x.inputs[2])
    L.new(x.outputs[0], o.inputs[0])
    m['lum'] = .8
    toy.MATS[k] = m
    return m


class cola(play):
    N, FPS, STILL = 20, 9, 6
    box = (0.26, 0.16, 0.64, 0.92)
    K, LOC, YAW = .92, V((-.44, .02, 0)), 52
    TAB = V((.10, -.20, 0))

    def build(s):
        room('#a8d5bf', skirt='#fbf3e3')
        # a little café: panels, a striped awning over the window, lamps, a shelf with cups
        for i in range(19):
            at(rbox(.22, .02, .62, .012, flat('#8cc3a9' if i % 2 else '#96cab2')), ((i - 9) * .235, YB - .01, .46))
        at(rbox(4.8, .05, .05, .014, paint('#fbf3e3')), (0, YB - .02, .80))
        at(rbox(1.34, .03, .84, .02, paint('#bfe1f2', rough=.5, coat=0, emit=.25)), (.72, YB - .01, 1.40))
        cut([(.2, 1.0), (1.3, 1.0), (1.3, 1.14), (1.05, 1.24), (.8, 1.13), (.5, 1.28), (.2, 1.12)], '#7db36c', YB - .05)
        disc(.10, '#f8d878', (1.12, YB - .05, 1.56))
        for x in (.06, .72, 1.38):
            at(rbox(.05, .06, .90, .014, paint(CREAM)), (x, YB - .05, 1.40))
        for z in (.97, 1.83):
            at(rbox(1.40, .07, .055, .014, paint(CREAM)), (.72, YB - .05, z))
        for i in range(8):
            at(rbox(.18, .30, .03, .012, paint('#d9634e' if i % 2 else CREAM)), (.72 + (i - 3.5) * .18, YB - .18, 1.90), (rad(28), 0, 0))
            at(ellipsoid(.090, .016, .06, paint('#d9634e' if i % 2 else CREAM), seg=24), (.72 + (i - 3.5) * .18, YB - .315, 1.825))
        sh = wood('#c99057', '#a36a38', scale=.6)
        at(rbox(.05, .22, 1.10, .014, sh), (-1.06, YB - .13, 1.28), (0, pi / 2, 0))
        for i, (c, h) in enumerate((('#e0a33a', .15), ('#d9634e', .11), ('#4f7fb5', .17), ('#f2efe2', .12), ('#7d6bb8', .15), ('#3f8f76', .11))):
            at(lathe([(0, 0), (.05, 0), (.066, .03), (.066, h), (.058, h), (.055, .03), (0, .02)], paint(c), seg=32), (-1.50 + i * .172, YB - .14, 1.307))
        # the table
        t, T = Group(), s.TAB
        top = .70
        at(cyl(.44, .05, wood('#e3b47c', '#c48b52', scale=.7), bev=.02, seg=96), T + V((0, 0, top - .05)))
        at(cyl(.045, top - .06, paint('#36457f')), T)
        at(cyl(.24, .035, paint('#36457f'), bev=.015), T)
        at(cyl(.150, .012, paint('#d9634e'), bev=.005), T + V((0, 0, top)))
        # the glass
        s.gl = V((T.x - (.0 if s.NO else .02), T.y, top + .012))
        H, r0, r1 = .40, .088, .122
        gl = lathe([(0, 0), (r0, 0), (r0 + .004, .012), (r1, H), (r1 - .006, H), (r0 - .004, .018), (0, .016)], clear(a=.03), seg=64)
        at(gl, s.gl)
        rim = tube([(cos(a) * r1, sin(a) * r1, H) for a in [i * TAU / 32 for i in range(32)]], .0045, paint('#ffffff', rough=.1), cyclic=True)
        at(rim, s.gl)
        s.lev = H * .86
        col = paint('#4a1d10', rough=.12, coat=.6)
        s.liq = lathe([(0, .02), (r0 - .007, .02), (lerp(r0, r1, .86) - .007, s.lev), (0, s.lev + .001)], col, seg=48)
        at(s.liq, s.gl)
        fo = at(cyl(lerp(r0, r1, .86) - .008, .014, paint('#c98d62', rough=.6), bev=.006), s.gl + V((0, 0, s.lev - .004)))
        for i, (x, y) in enumerate(((.042, -.04), (-.048, -.015), (.0, .048))):
            at(rbox(.058, .058, .058, .012, paint('#eaf6fb', rough=.08, coat=1)), s.gl + V((x, y, s.lev + .004)), (.4 * i, .3, i))
        lem = at(cyl(.080, .018, paint('#f6d75e'), bev=.006), s.gl + V((-.105 if s.NO else .110, -.03, H + .012)), (pi / 2, 0, rad(18)))
        at(cyl(.064, .021, paint('#fdf0b0'), bev=.005), s.gl + V((-.105 if s.NO else .110, -.0315, H + .012)), (pi / 2, 0, rad(18)))
        s.bub = [ellipsoid(.0115, .0115, .0115, paint('#f0cba4', rough=.2), seg=12) for _ in range(9)]
        s.f = Kid('ann', **MARY, eyes='open', mouth='small' if s.NO else None)
        if not s.NO:
            s.f.face('closed', 'o')
            for k in ('f_mo', 'f_lip'):                     # lips around the straw
                s.f.parts[k].data.transform(M.Translation(surf(0, -.365)) @ M.Scale(.55, 4) @ M.Translation(-surf(0, -.365)))
        s.pose(0)
        bpy.context.view_layer.update()
        if s.NO:
            tip = s.gl + V((-.11, -.01, H + .19))
        else:
            tip = s.f.m['hd'] @ (surf(0, -.365) * 1.035)
        b = s.gl + V((.02, .01, .03))
        el = s.gl + V((-.03, .0, H + .02)) if s.NO else V((s.gl.x - .05, s.gl.y + .01, s.gl.z + H + .035))
        pts = [b, b.lerp(el, .55), el, el.lerp(tip, .25) + V((0, 0, .022)), tip]
        st = tube(pts, .0165, paint('#fffaf0', rough=.3))
        for i in range(9):                                  # red rings on the straw
            u = .35 + i * .075
            a = pts[1].lerp(pts[2], (u - .35) / .30) if u < .65 else pts[2].lerp(pts[4], (u - .65) / .35)
            d = (pts[2] - pts[1]) if u < .65 else (pts[4] - pts[2])
            o = cyl(.0182, .026, paint('#d9534a'), bev=.002, seg=20)
            o.matrix_world = orient(a, a + d)
        s.who(s.f)
        s.solo = (gl, s.liq, rim, st, lem, *[o for o in bpy.data.objects if o.type == 'MESH' and (o.location - T).xy.length < .02 and o.location.z < .70])

    def pose(s, t):
        a = t * TAU
        if not s.NO:
            g = win(sin(a * 2) * .5 + .5, 0, 1)            # gulps
            s.bob = g
            hl = rpt(s.LOC, s.YAW, s.K, s.gl + V((-.085, .105, .16)))
            hr = rpt(s.LOC, s.YAW, s.K, s.gl + V((-.055, -.130, .15)))
            put(s.f, s.LOC, s.YAW, s.K, hip=(0, .07, -.02 + .004 * g), chest=(rad(21), 0, 0), head=(rad(-4 + 1.6 * g), 0, 0), hands={'L': hl, 'R': hr}, feet={'L': (.12, .05, ANK), 'R': (-.12, -.03, ANK)},
                elbow={'L': (.8, .2, -.7), 'R': (-.8, .2, -.7)}, palm={'L': (-1, -.2, 0), 'R': (1, -.2, 0)}, swing=(rad(-20) + .06 * g, 0))
        else:
            n = sin(a * 2)
            put(s.f, V((-.62, .05, 0)), 20, s.K, hip=(.012 * n, .02, -.01), chest=(rad(-4), 0, rad(-4)), head=(rad(3), rad(3) * n, rad(-4) + rad(21) * n), elbow={'L': (.9, .3, -.5), 'R': (-.9, .3, -.5)},
                hands={'L': (.35 + .015 * n, -.33, .98 + .01 * n), 'R': (-.29, -.06, .60)}, feet={'L': (.12, -.02, ANK), 'R': (-.12, .02, ANK)}, palm={'L': (-.1, -.3, 1), 'R': (1, 0, 0)}, swing=(0, .32 * sin(a * 2 - .7)))

    def frame(s, t):
        s.pose(t)
        for i, o in enumerate(s.bub):
            u = (t * (1 if s.NO else 2) + i / 9 * 1.7) % 1
            q = i * 2.4
            o.matrix_world = M.LocRotScale(s.gl + V((cos(q) * .070 * (.84 + .28 * u), -(.062 + .024 * abs(sin(q))) * (.95 + .32 * u), .03 + u * (s.lev - .05))), Euler((0, 0, 0)), V((.6 + .6 * u,) * 3))


class cola_no(cola):
    NO, N, FPS, STILL = True, 16, 9, 2
    box = (0.2, 0.12, 0.68, 0.92)


# ───────────────────────── 3 The clowns are holding balloons. ─────────────────────────
class Clown(Kid):
    def __init__(s, look, hat, **k):
        super().__init__(look, **k)
        P, L = s.parts, toy.LOOK[look]
        bpy.data.objects.remove(P.pop('hair'))
        m, r, B = paint(L['hair'], rough=.8, coat=0), random.Random(3), []
        for i in range(70):                                 # a wig of curls; the forehead stays free
            a, e = r.uniform(-pi, pi), r.uniform(-.55, 1.15)
            if abs(a) < 1.18 and e < .95 or e < -.35 and abs(a) < 1.9:
                continue
            p = V((sin(a) * cos(e), -cos(a) * cos(e), sin(e))) * (HEAD_R * 1.06)
            B.append(at(ellipsoid(.098, .098, .098, m, seg=16), p))
        for sg in (-1, 1):
            for z, q in ((.10, .125), (-.05, .135), (-.17, .10)):
                B.append(at(ellipsoid(q, q, q, m, seg=20), (sg * (HEAD_R + .045), .03, z)))
        P['h_wig'] = merge(B, m, voxel=.014, smooth_it=3)
        P['h_hat'] = h = lathe([(.005, .30), (.02, .29), (.115, .02), (.135, 0), (.12, -.01)][::-1], paint(hat), seg=48)
        T = M.Translation((.05, -.02, HEAD_R * 1.10)) @ M.Rotation(rad(10), 4, 'Y')
        h.data.transform(T)
        for i, z in enumerate((.305, .17, .07)):
            q = ellipsoid(.042 if i == 0 else .024, .042 if i == 0 else .024, .042 if i == 0 else .024, paint('#fffaf0', rough=.8, coat=0), seg=20)
            q.data.transform(T @ M.Translation((0, 0 if i == 0 else -(.135 - z * .42), z)))
            P[f'h_p{i}'] = q
        n = ellipsoid(.066, .066, .062, paint('#d8382f', rough=.15, coat=1), seg=32)
        n.data.transform(M.Translation(surf(0, -.10, .030)))
        bpy.data.objects.remove(P.pop('nose'))
        P['nose'] = n
        # the white smile
        bm, g = bmesh.new(), []
        for i in range(25):
            a = i / 24 * 2 - 1
            g.append([bm.verts.new(surf(a * .36, -.335 + .05 * a * a + (v / 8 * 2 - 1) * .165 * sqrt(max(0, 1 - a * a)), .0022)) for v in range(9)])
        for i in range(24):
            for j in range(8):
                bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        P['f_white'] = from_bm(bm, 'white', paint('#fffaf2', rough=.5))
        for sd in 'LR':                                     # very big shoes
            for q in ('fo', 'sl'):
                P[q + sd].data.transform(M.Diagonal((1.30, 1.42, 1.0, 1)))
        # ruff, pompons
        pts = []
        for i in range(72):
            a = i / 72 * TAU
            q = .165 + .045 * (.5 + .5 * sin(a * 12))
            pts.append((cos(a) * q, sin(a) * q * .9, .455 + .030 * sin(a * 12 + 1.5)))
        w = s.wear = [tube(pts, .022, paint('#fffaf0', rough=.7, coat=0), cyclic=True), tube([(x * .82, y * .82, z + .03) for x, y, z in pts], .020, paint(hat), cyclic=True)]
        for z in (.33, .08):
            b = ellipsoid(.042, .030, .042, paint(hat), seg=24)
            b.data.transform(M.Translation((0, -.165, z)))
            w.append(b)


class clowns(play):
    N, FPS, STILL = 20, 9, 2
    box = (0.1, 0.04, 0.9, 0.92)
    K = .76
    P = (((-.66, -.05, 0), 10), ((.66, -.05, 0), -10))
    COLS = ('#d9534a', '#4f8fc4', '#f0bd46'), ('#5aa873', '#e2813a', '#8a73c4')
    OFF = (-.13, .16, .74), (.20, .04, .98), (.50, .12, .66)

    def build(s):
        room('#f6e0b2', skirt='#d9634e', floor=('#e2b37c', '#c68d55'))
        for i in range(15):                                 # the big top
            a, b = rad(-6 + 12.8 * i), rad(-6 + 12.8 * (i + 1))
            f = lambda q: (cos(q) * 3.1, 2.62 - abs(sin(q)) * 3.3)
            if i % 2:
                cut([(0, 2.62), f(a), f(b)], '#e9a273', YB - .02)
        for x, h, c in ((-1.62, .50, '#4f8fc4'), (1.62, .50, '#8a73c4')):   # two drums to stand on
            at(lathe([(0, 0), (.34, 0), (.30, h), (0, h)], paint(c), seg=64), (x, .80, 0))
            at(cyl(.315, .05, paint(GOLD), bev=.015), (x, .80, h - .02))
            at(cyl(.355, .05, paint(GOLD), bev=.015), (x, .80, 0))
            for i in range(9):
                a = -pi + i * pi / 8
                at(star(.055, .012, paint('#fff3d6')), (x + cos(a) * .325, .80 + sin(a) * .325, h * .50), (0, 0, a + pi / 2))
        fl = [(-2.2 + .2 * i, 1.97 - .20 * sin(pi * (i % 11) / 11)) for i in range(23)]
        at(tube([(x, 0, z) for x, z in fl], .008, paint('#8d4f6e')), (0, .98, 0))
        for i, (x, z) in enumerate(fl[:-1]):
            cut([(x + .03, z - .01), (x + .17, z - .01), (x + .10, z - .20)], ('#d9534a', '#4f8fc4', '#5aa873', '#8a73c4')[i % 4], .97, d=.012, bev=.003)
        at(cyl(1.28, .02, flat('#e0705c'), bev=.008, seg=96, sy=.56), (0, -.10, -.002))
        at(cyl(1.12, .024, flat('#f7dfae'), bev=.008, seg=96, sy=.56), (0, -.10, -.002))
        no = s.NO
        s.f = [Clown('clown1', '#4f8fc4', eyes='open' if no else 'happy', mouth='o' if no else 'laugh'), Clown('clown2', '#f0bd46', eyes='open', mouth='o' if no else 'open')]
        s.b, s.st = [], []
        for c in s.COLS:
            for q in c:
                o = lathe(smooth_profile([(0, -.235), (.03, -.232), (.105, -.165), (.178, -.03), (.188, .06), (.150, .165), (.07, .215), (0, .225)]), paint(q, rough=.10, coat=1), seg=48)
                kn = lathe([(0, -.275), (.030, -.272), (.014, -.240), (0, -.232)], paint(q, rough=.2), seg=20)
                s.b.append((o, kn))
                s.st.append(tube([(0, 0, 0)] * 4, .0055, paint('#6a5560')))
        s.who(*s.f)
        s.solo = (*[o for p in s.b for o in p], *s.st)

    def string(s, o, pts):
        for bp, p in zip(o.data.splines[0].bezier_points, pts):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = 'AUTO'

    def frame(s, t):
        a = t * TAU
        for n, (f, (loc, yaw)) in enumerate(zip(s.f, s.P)):
            sg = -1 if n == 0 else 1                         # the outer hand holds the strings
            out, inn = ('R', 'L') if n == 0 else ('L', 'R')
            ph = a + n * 1.4
            loc = V(loc)
            if not s.NO:
                b = abs(sin(ph))
                hz = 1.10 + .05 * sin(ph * 2)
                hand = V((sg * .34, -.26, hz))
                put(f, loc + V((0, 0, .05 * b)), yaw, s.K, hip=(.03 * sin(ph), 0, -.02), hiprot=(0, rad(4) * sin(ph), 0), chest=(0, rad(-6) * sin(ph), 0), head=(rad(-5), rad(8) * sin(ph), rad(-10) * sg),
                    hands={out: hand, inn: (-sg * .44, -.10, .98 + .16 * sin(ph * 2 + 1))}, feet={'L': (.13, -.02, ANK), 'R': (-.13, -.02, ANK)}, footyaw=(rad(22), rad(-22)),
                    footpitch=(rad(12) * b, rad(12) * b), elbow={'L': (.8, .2, -.6), 'R': (-.8, .2, -.6)}, palm={inn: (0, -1, .2)})
                h = f.m['hand' + out].translation + V((0, 0, .05))
                for i in range(3):
                    x, y, z = s.OFF[i]
                    c = h + V((sg * x * .84 + .045 * sin(ph + i * 1.2 - .5), y, z * .80 + .025 * sin(ph * 2 + i)))
                    s.balloon(n * 3 + i, c, h, rad(10) * sin(ph + i * 1.2))
            else:
                go = win(t, .06, .22)                       # the fingers open
                up = max(0, t - .10) / .90
                hand = V((sg * .34, -.26, 1.10)).lerp(V((sg * .44, -.20, 1.44 - .10 * win(t, .6, 1))), win(t, .14, .42))
                look_ = win(t, .12, .36)
                hop = bell(t, .24, .50) * .10
                wave = win(t, .55, .75) * sin(t * 26 + n) * .07
                put(f, loc + V((0, 0, hop)), yaw, s.K, hip=(0, 0, -.02), chest=(rad(-5) * look_, 0, 0), head=(rad(-4 - 24 * look_), rad(4) * sin(t * 9 + n), rad(-10 * sg * (1 - look_))),
                    hands={out: hand + V((wave, 0, 0)), inn: V((-sg * .44, -.10, .95)).lerp(V((-sg * .42, -.20, 1.42 - .12 * win(t, .6, 1) * n)), win(t, .18, .46)) + V((wave, 0, 0))},
                    feet={'L': (.13, -.02, ANK), 'R': (-.13, -.02, ANK)}, footyaw=(rad(22), rad(-22)), footpitch=(rad(25) * hop * 8,) * 2, elbow={'L': (.9, .1, -.5), 'R': (-.9, .1, -.5)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)})
                if t <= .08:
                    s.h0 = getattr(s, 'h0', {})
                h = s.hold(n)
                for i in range(3):
                    x, y, z = s.OFF[i]
                    rise = (1.9 + .35 * i) * max(0, up - .03 * i) ** 1.35
                    c = h + V((sg * x * .84 + .07 * sin(t * 9 + i * 1.2) * min(1, up * 3) + sg * .12 * up, y, z * .80 + rise))
                    s.balloon(n * 3 + i, c, h + V((.05 * sin(t * 12 + i) * min(1, up * 3) + sg * .14 * up, 0, rise * .96 - .02 * i * min(1, up * 4))), rad(9) * sin(t * 10 + i))

    def hold(s, n):
        loc, yaw = s.P[n]
        sg = -1 if n == 0 else 1
        return wpt(V(loc), yaw, s.K, (sg * .35, -.28, 1.16))

    def balloon(s, i, c, h, tilt):
        m = M.LocRotScale(c, Euler((0, tilt, 0)), V((.90,) * 3))
        for o in s.b[i]:
            o.matrix_world = m
        k = m @ V((0, 0, -.27))
        s.string(s.st[i], [k, k.lerp(h, .33) + V((.02, 0, 0)), k.lerp(h, .70) + V((-.015, 0, 0)), h])


class clowns_no(clowns):
    NO, N, FPS, MODE, STILL = True, 24, 10, 'once', 12
    box = (0.08, 0, 0.92, 0.95)


# ───────────────────────── 4 I’m taking pictures of my friends. ─────────────────────────
class photo(play):
    N, FPS, STILL = 24, 10, 20
    box = (0.12, 0.06, 0.92, 0.94)
    K = .80

    def build(s):
        room('#b7dcee', floor=('#9fce7c', '#8fc26d'))
        disc(.26, '#fbe2a0', (-1.25, YB - .03, 1.66))
        disc(.20, '#fdf0c4', (-1.25, YB - .05, 1.66))
        hill = lambda c, y, h, w, p: cut([(-2.6, 0)] + [(-2.6 + 5.2 * i / 40, h + w * sin(i / 40 * 7 + p)) for i in range(41)] + [(2.6, 0)], c, y)
        hill('#9ccb9a', YB - .06, .92, .14, .4)
        hill('#84bb7c', YB - .12, .64, .12, 2.6)
        hill('#6fae67', YB - .20, .34, .07, 4.9)
        for x, z, k in ((.55, 1.66, 1), (1.45, 1.86, .7), (-.25, 1.88, .6)):
            for dx, dz, q in ((0, 0, .13), (.15, -.03, .10), (-.15, -.03, .10), (.06, .07, .09)):
                disc(q * k, '#fdfeff', (x + dx * k, YB - .04 - .008 * abs(dx * 10), z + dz * k), d=.02)
        bark = wood('#a9774b', '#7f5433', scale=.8)
        for X, Y, h in ((1.55, .72, 1), (-1.66, .82, .80)):
            at(tube([(0, 0, -.02), (.02, 0, .40), (0, 0, .85 * h)], .080, bark, radii=[1.3, 1, .75]), (X, Y, 0))
            for i, (x, y, z, q) in enumerate(((0, 0, 1.28, .36), (-.24, .03, 1.06, .27), (.25, 0, 1.05, .27), (.02, -.14, 1.04, .26))):
                at(ellipsoid(q * h, q * h * .9, q * h * .9, flat('#5fa052' if i % 2 else '#78b45f')), (X + x * h, Y + y, z * h))
        r = random.Random(7)
        for i in range(26):
            x, y = r.uniform(-1.8, 1.8), r.uniform(-1.05, .85)
            if abs(y + .05) < .30 and abs(x) < 1.6:
                continue
            at(tube([(0, 0, 0), (0, 0, .07)], .007, paint('#4f9050'), smooth=False), (x, y, 0))
            at(ellipsoid(.034, .034, .019, paint(('#fffaf0', '#f5b9c9', '#f0c34c')[i % 3]), seg=16), (x, y, .08))
        no = s.NO
        s.me = Kid('me', eyes='open', mouth='small' if no else 'smile')
        s.fr = [Kid('sam', eyes='open', mouth='small' if no else 'laugh'), Kid('ann', **LILY, eyes='open' if no else 'happy', mouth='small' if no else 'open')]
        # the camera: lens towards -Y
        C, body, dark = Group(), paint('#3a4674', rough=.45), paint('#22283f', rough=.3)
        C.add(rbox(.25, .10, .155, .022, body))
        C.add(rbox(.252, .102, .045, .012, paint('#e9e3d4')), (0, 0, .050))
        C.add(cyl(.062, .065, dark, bev=.01), (0, -.045, -.012), (pi / 2, 0, 0))
        C.add(cyl(.070, .020, paint(GOLD), bev=.006), (0, -.050, -.012), (pi / 2, 0, 0))
        C.add(ellipsoid(.046, .012, .046, paint('#7fb6e0', rough=.05, coat=1)), (0, -.112, -.012))
        C.add(rbox(.085, .060, .045, .010, body), (0, 0, .095))
        C.add(rbox(.065, .012, .028, .005, paint('#fffbe8', rough=.2, emit=.5)), (0, -.032, .097))
        C.add(cyl(.018, .018, paint('#d9534a'), bev=.005, seg=24), (-.085, 0, .077))
        s.C = C
        s.fl = [sheet_([(cos(i * pi / 8) * (q if i % 2 == 0 else q * .36), sin(i * pi / 8) * (q if i % 2 == 0 else q * .36)) for i in range(16)], .006, paint(c, rough=1, coat=0, emit=e), 0) for q, c, e in ((.40, '#fff3c0', 1.8), (.26, '#ffffff', 3))]
        for o in s.fl:
            o['fx'] = 1
        s.lamp = area('flash', (-.6, -.7, 1.3), (.9, 0, .9), .5, 0, (1, .98, .92))
        s.strap = tube([(0, 0, 0)] * 5, .012, paint('#8d5a34'))
        s.who(s.me, *s.fr)
        s.solo = (C,)

    SHOTS = (.20, .70)

    def frame(s, t):
        k, a = s.K, t * TAU
        fl = [V((.44, .06, 0)), V((1.08, .0, 0))]
        fy = (-30, -38)
        if not s.NO:
            # two poses: hands up high … arm in arm
            p = win(t, .30, .48) - win(t, .80, .98)
            fire = max(bell(t, q - .06, q + .08) for q in s.SHOTS)
            ml, my = V((-.98, -.16, 0)), 62
            press = max(bell(t, q - .12, q + .06) for q in s.SHOTS)
            cm = V((.0, -.44, 1.375))
            put(s.me, ml, my, k, hip=(0, .03, -.05 - .015 * press), chest=(rad(6), 0, 0), head=(rad(2), rad(-4), 0), hands={'L': cm + V((.145, .03, -.035)), 'R': cm + V((-.145, .03, -.02 + .01 * press))}, feet={'L': (.14, -.10, ANK), 'R': (-.14, .10, ANK)},
                elbow={'L': (.8, 0, -.8), 'R': (-.8, 0, -.8)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)})
            m = M.Translation(wpt(ml, my, k, cm)) @ rz(rad(my)) @ M.Diagonal((1, 1, 1, 1))
            s.C.put(m)
            at_ = m @ V((0, -.09, .10))
            for i, o in enumerate(s.fl):
                o.matrix_world = M.LocRotScale(at_ + V((.04, -.05 - .02 * i, .0)), Euler((0, a * 2 + i, 0)), V((max(.001, fire * .62),) * 3))
            s.lamp.data.energy = 34 * fire
            jump = bell(t, .05, .27) * .16
            for i, f in enumerate(s.fr):
                sg = 1 if i else -1
                up = {'L': V((.38, -.10, 1.46)), 'R': V((-.38, -.10, 1.46))}
                hug = {'L': V((.44, .02, 1.02)), 'R': V((-.42, -.16, 1.30))} if i == 0 else {'L': V((.36, -.20, 1.32)), 'R': V((-.46, .02, 1.02))}
                hd = {q: up[q].lerp(hug[q], p) for q in 'LR'}
                put(f, fl[i] + V((0, 0, jump * k * (1 - p))), fy[i] * 1.0, k, hip=(0, 0, -.01), chest=(rad(-3), rad(-7) * sg * p * -1, 0), head=(rad(-4), rad(12) * sg * p * -1, rad(-10)), hands=hd,
                    feet={'L': (.13 + .05 * jump * 6, 0, ANK), 'R': (-.13 - .05 * jump * 6, 0, ANK)}, footpitch=(rad(24) * jump * 6, rad(24) * jump * 6), elbow={'L': (.9, .2, -.3), 'R': (-.9, .2, -.3)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)}, swing=(rad(-12) * jump * 6, 0))
        else:
            n = sin(a * 2)
            ml, my = V((-.98, -.20, 0)), 22
            cm = V((.0, -.34, .88))
            put(s.me, ml, my, k, hip=(0, 0, -.01), head=(rad(3), rad(3) * n, rad(18) * n), hands={'L': cm + V((.15, .05, -.02)), 'R': cm + V((-.15, .05, -.02))}, feet={'L': (.12, 0, ANK), 'R': (-.12, 0, ANK)}, elbow={'L': (.9, .3, -.4), 'R': (-.9, .3, -.4)}, palm={'L': (-1, 0, 0), 'R': (1, 0, 0)})
            s.C.put(M.Translation(wpt(ml, my, k, cm)) @ rz(rad(my)) @ M.Rotation(rad(34), 4, 'X'))
            for o in s.fl:
                o.matrix_world = M.Translation((0, 9, -5))
            b = win(sin(a) * .5 + .5, .2, .8)
            put(s.fr[0], fl[0], -24, k, hip=(0, 0, .004 * n), head=(rad(2), rad(8) * b, rad(-34)), hands={'L': V((.30, -.04, .62)).lerp(V((.46, -.26, 1.00)), b), 'R': V((-.30, -.04, .62)).lerp(V((-.46, -.26, 1.00)), b)}, feet={'L': (.12, 0, ANK), 'R': (-.12, 0, ANK)},
                elbow={'L': (.6, .6, -.7), 'R': (-.6, .6, -.7)}, palm={'L': (0, -.3, 1), 'R': (0, -.3, 1)})
            put(s.fr[1], fl[1], -30, k, head=(rad(4), rad(-10), rad(-30)), hands={'R': (-.20 - .02 * sin(a * 3), -.24, 1.42 + .025 * sin(a * 3)), 'L': (.25, -.10, .68)}, feet={'L': (.12, 0, ANK), 'R': (-.12, 0, ANK)}, elbow={'R': (-1, .1, -.1), 'L': (.9, .6, 0)}, palm={'R': (1, .4, 0)}, swing=(0, .05 * n))
        # the strap of the camera around the neck
        nk = s.me.m['che']
        q = [nk @ V((-.115, -.02, .435)), nk @ V((0, .11, .455)), nk @ V((.115, -.02, .435))]
        c = s.C.items[0][0].matrix_world
        L = [c @ V((-.125, 0, .05)), q[0], q[1], q[2], c @ V((.125, 0, .05))]
        for bp, p_ in zip(s.strap.data.splines[0].bezier_points, L):
            bp.co = p_
            bp.handle_left_type = bp.handle_right_type = 'AUTO'


class photo_no(photo):
    NO, N, FPS, STILL = True, 20, 9, 5
    box = (0.14, 0.14, 0.9, 0.92)


# ───────────────────────── 5 You’re feeling tired. ─────────────────────────
class tired(play):
    N, FPS, STILL = 24, 8, 12
    box = (0.28, 0.12, 0.74, 0.98)
    K = .90

    def build(s):
        no = s.NO
        room('#b3a8dc' if not no else '#c9bdea', skirt='#fbf3e3', floor=('#dcae7e', '#c08c5a'))
        r = random.Random(4)
        for i in range(24):
            x, z = -2.1 + .38 * (i % 12) + .19 * (i // 12), .55 + .62 * (i // 12) + .22 * (i % 2)
            at(star(.045, .008, flat('#cfc6ee' if not no else '#e2daf7')), (x, YB - .004, z))
        # the window: a moon at night, the sun in the morning
        sky = paint('#3f5390', rough=.6, coat=0, emit=.25) if not no else paint('#bfe3f5', rough=.6, coat=0, emit=.5)
        at(rbox(.96, .03, .86, .02, sky), (1.02, YB - .01, 1.42))
        if not no:
            a = [(cos(q) * .17, sin(q) * .17) for q in [rad(60 + 240 * i / 24) for i in range(25)]] + [(.055 + cos(q) * .150, .03 + sin(q) * .150) for q in [rad(285 - 210 * i / 20) for i in range(21)]]
            at(sheet_(a, .015, paint('#fdeeb4', rough=.5, emit=.9), 0), (1.16, YB - .05, 1.55), (0, rad(-14), 0))
            for x, z, q in ((.74, 1.66, .035), (.88, 1.34, .026), (1.30, 1.24, .030), (.70, 1.22, .022)):
                at(star(q, .008, paint('#fdeeb4', rough=.5, emit=.9)), (x, YB - .05, z))
        else:
            disc(.17, '#fbd45e', (1.18, YB - .045, 1.56), d=.02)
            for i in range(12):
                q = rad(i * 30)
                at(rbox(.022, .012, .085, .005, flat('#fbd45e')), (1.18 + cos(q) * .25, YB - .045, 1.56 + sin(q) * .25), (0, -q + pi / 2, 0))
            cut([(.56, 1.0), (1.48, 1.0), (1.48, 1.14), (1.2, 1.24), (.9, 1.13), (.56, 1.22)], '#8cc27a', YB - .06, d=.015, bev=.004)
        for x in (.54, 1.02, 1.50):
            at(rbox(.05, .06, .94, .014, paint(CREAM)), (x, YB - .05, 1.42))
        for z in (.97, 1.87):
            at(rbox(1.02, .08, .055, .014, paint(CREAM)), (1.02, YB - .05, z))
        # the bed
        w = wood('#d9a571', '#b97e49', scale=.6)
        B = Group()
        B.add(rbox(1.50, .84, .18, .03, w), (0, 0, .22))
        B.add(rbox(1.42, .78, .18, .07, paint('#fbf6ec', rough=.8, coat=0)), (0, 0, .36))
        B.add(rbox(.96, .84, .15, .065, paint('#5f8fc8', rough=.8, coat=0)), (.24, 0, .42))
        B.add(rbox(.14, .85, .155, .06, paint('#f4f0e4', rough=.8, coat=0)), (-.25, 0, .425))
        for i in range(3):
            for j in range(2):
                B.add(star(.07, .010, paint('#f7d98a', rough=.7, coat=0)), (.02 + i * .24, -.17 + j * .36 + .05, .497), (pi / 2, 0, 0))
                B.add(star(.06, .010, paint('#f7d98a', rough=.7, coat=0)), (.02 + i * .24, -.428, .42), (0, 0, 0))
        if no:
            B.add(rbox(.40, .56, .16, .075, paint('#fffaf0', rough=.9, coat=0)), (-.50, .02, .50), (0, rad(-14), 0))
        for x, h in ((-.76, .78), (.76, .52)):
            B.add(rbox(.07, .88, h, .03, w), (x, 0, h / 2))
            for y in (-.42, .42):
                B.add(ellipsoid(.055, .055, .055, w), (x, y, h + .02))
        B.put(M.Translation((-1.02, .70, 0)))
        at(cyl(.92, .016, flat('#6fb0a3'), bev=.006, seg=96, sy=.52), (.28, -.28, -.002))
        at(cyl(.76, .020, flat('#f4ecd8'), bev=.006, seg=96, sy=.50), (.28, -.28, -.002))
        at(cyl(.66, .023, flat('#6fb0a3'), bev=.006, seg=96, sy=.49), (.28, -.28, -.002))
        # a bedside lamp
        at(cyl(.20, .035, w, bev=.012), (1.52, .66, .50))
        at(cyl(.04, .50, w), (1.52, .66, 0))
        at(cyl(.15, .03, w, bev=.01), (1.52, .66, 0))
        at(lathe([(.07, 0), (.035, .03), (.030, .10), (.018, .16)], paint('#d9634e'), seg=32), (1.52, .66, .535))
        at(lathe([(.155, 0), (.10, .18), (.095, .18), (.150, 0)], paint('#ffe6a8', rough=.6, emit=.9 if not no else .15), seg=48), (1.52, .66, .68))
        # the child in pyjamas
        s.f = f = Kid('sleepy', eyes='happy' if no else 'closed', mouth='laugh' if no else 'o', brows='up' if no else 'sad')
        P = f.parts
        for sd in 'LR':
            for q in ('fa', 'el'):
                P[q + sd].data.materials[0] = P['ua' + sd].data.materials[0]
            P['fa' + sd].data.transform(M.Diagonal((1.22, 1.22, .90, 1)))
            for q in ('kn', 'si', 'so'):
                P[q + sd].data.materials[0] = P['pelvis'].data.materials[0]
                P[q + sd].data.transform(M.Diagonal((1.18, 1.18, 1, 1)))
        w_ = f.wear = []
        st = paint('#f4f7fb')
        for z in (.10, .20, .30, .38):
            b = ellipsoid(.017, .010, .017, paint('#f0c34c'), seg=16)
            b.data.transform(M.Translation((0, -.160 if z < .35 else -.135, z)))
            w_.append(b)
        # the night-cap
        c = paint('#6f9fd0', rough=.7, coat=0)
        R = HEAD_R
        cap = ellipsoid(R * 1.14, R * 1.13, R * 1.10, c, seg=64)
        bm = bmesh.new()
        bm.from_mesh(cap.data)
        n = V((0, .30, .95)).normalized()
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * .165, plane_no=-n, clear_outer=True)
        bm.to_mesh(cap.data)
        bm.free()
        cap.modifiers.new('s', 'SOLIDIFY').thickness = .02
        P['h_cap'] = cap
        bm = bmesh.new()
        bm.from_mesh(P['hair'].data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * .17, plane_no=n, clear_outer=True)
        bm.to_mesh(P['hair'].data)
        bm.free()
        rim = tube([(cos(a) * R * 1.11, sin(a) * R * 1.10, 0) for a in [i * TAU / 24 for i in range(24)]], .042, paint('#fffaf0', rough=.9, coat=0), cyclic=True)
        rim.data.transform(M.Translation(n * .165) @ V((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4())
        P['h_rim'] = rim
        s.tail = tube([(0, 0, 0)] * 4, .105, c, radii=[1.9, 1.35, .75, .32])
        s.pom = ellipsoid(.068, .068, .068, paint('#fffaf0', rough=.95, coat=0), seg=24)
        # the pillow
        p = ellipsoid(1, 1, 1, paint('#fffaf0', rough=.9, coat=0), seg=48)
        for v in p.data.vertices:
            x, y, z = v.co
            q = lambda a: math.copysign(abs(a) ** .62, a)
            v.co = (q(x) * .25, y * .10, q(z) * .19)
        s.pil = p
        s.who(f)
        s.solo = (s.tail, s.pom, p)

    def cap(s, sway, up=0):
        """The soft end of the night-cap: it hangs to the side, or flies up in a jump."""
        h = s.f.m['hd']
        a = h @ V((0, .05, HEAD_R * .95))
        L = [a, a + V((.10 + .3 * sway, .02, .11 + .05 * up)), a + V((.27 + .5 * sway, .0, .02 + .22 * up)), a + V((.36 + .7 * sway, -.01, -.13 + .42 * up))]
        for bp, p in zip(s.tail.data.splines[0].bezier_points, L):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        s.pom.matrix_world = M.Translation(L[3] + V((.01, 0, -.03)))

    def mouth(s, k):
        """The o of the mouth opens and shuts."""
        c = surf(0, -.365)
        q = s.f.m['hd'] @ M.Translation(c) @ M.Diagonal((lerp(.75, 1.25, k), 1, lerp(.22, 1.35, k), 1)) @ M.Translation(-c)
        for n in ('f_mo', 'f_lip'):
            s.f.parts[n].matrix_world = q

    def frame(s, t):
        a, k, f = t * TAU, s.K, s.f
        L = V((.26, -.26, 0))
        if not s.NO:
            y = bell(t, .30, .80)                           # a long yawn; before and after it the head drops
            nod = bell(t, .84, 1.16) + bell(t + 1, .84, 1.16)
            sw = sin(a)
            hx = V((-.17, -.335, 1.36)).lerp(V((-.28, -.12, .70)), 1 - win(y, .05, .60))
            put(f, L, -6, k, hip=(.02 * sw, .0, -.045 - .02 * nod), hiprot=(0, rad(2) * sw, 0), chest=(rad(9 - 13 * y + 5 * nod), rad(3) * sw, 0), head=(rad(12 - 24 * y + 15 * nod), rad(7 + 4 * sw), rad(4)),
                hands={'R': hx, 'L': (.27, -.24, .84 + .02 * y)}, feet={'L': (.10, .02, ANK), 'R': (-.10, -.03, ANK)}, knee={'L': (.05, -1, 0), 'R': (-.05, -1, 0)}, elbow={'L': (.9, .5, -.3), 'R': (-1, .1, -.5)}, palm={'R': (1, .3, 0), 'L': (-1, -.4, 0)})
            s.mouth(win(y, .1, .9))
            s.pil.matrix_world = M.Translation(wpt(L, -6, k, (.33, -.235, .68 + .02 * y))) @ M.Rotation(rad(12), 4, 'Y') @ rz(rad(-22)) @ M.Rotation(rad(8), 4, 'X')
            s.cap(.02 * sw)
        else:
            u = (t * 2) % 1                                 # two jumps in the loop
            j = max(0, sin(pi * win(u, .18, .92)))if u > .18 else 0
            j = 4 * ((u - .2) / .7) * (1 - (u - .2) / .7) if .2 < u < .9 else 0
            sq = bell(u, 0, .22) + bell(u, .88, 1.05)
            sd = 1 if t < .5 else -1
            put(f, L + V((0, 0, .21 * j)), 4 * sd, k, hip=(0, 0, -.075 * sq - .01), chest=(rad(7) * sq - rad(4) * j, rad(4) * sd * j, 0), head=(rad(-7) * j + rad(4) * sq, rad(6) * sd * j, 0),
                hands={'L': V((.40, -.14, .84)).lerp(V((.43, -.08, 1.47)), j), 'R': V((-.40, -.14, .84)).lerp(V((-.43, -.08, 1.47)), j)},
                feet={'L': V((.13, 0, ANK)).lerp(V((.30, .03, ANK + .05)), j), 'R': V((-.13, 0, ANK)).lerp(V((-.30, .03, ANK + .05)), j)}, footpitch=(rad(26) * j, rad(26) * j), elbow={'L': (.9, .3, -.4), 'R': (-.9, .3, -.4)}, palm={'L': (0, -1, 0), 'R': (0, -1, 0)})
            s.cap(.06 * sd * j, .9 * bell(u, .45, 1.0) + .2 * j)
            s.pil.matrix_world = M.LocRotScale(V((1.04, -.34, .105)), Euler((rad(88), 0, rad(24))), V((1, 1, 1)))


class tired_no(tired):
    NO, N, FPS, STILL = True, 20, 12, 5
    box = (0.24, 0, 0.78, 1)
