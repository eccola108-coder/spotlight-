"""python party.py out.png shot w h samples threads folder-with-people : the photos of the party (1 streamers, 2 lemonade, 3 clowns, 4 singer, 5 everybody)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from guests import *; from look import *
out, shot, W, HH, n, th = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]); DIR = os.path.abspath(sys.argv[7]); t0 = time.time(); reset('#f2e4dc', .50); g = np.random.default_rng(5); BACK = 1.9
def box(c, h, m, r=.006): bpy.ops.mesh.primitive_cube_add(size=2, location=c); o = bpy.context.object; o.scale = h; bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 3; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
box((0, 0, -.05), (9, 9, .05), mat('floor', '#bcdccd', rough=.45, spec=.35)); box((0, BACK + .1, 2), (9, .1, 2.2), mat('wall', '#e6beb6', rough=.9, spec=.2, bump=('noise', 40, .06, .002))); box((0, BACK - .012, .07), (9, .014, .07), mat('skirting', '#f6eee4', rough=.5), .008)
FANS = [(-1.95, 1.60, .40, 0), (-1.12, 1.12, .27, 1), (-.42, 1.74, .43, 2), (.34, 1.20, .29, 3), (1.05, 1.74, .41, 0), (1.80, 1.22, .30, 1), (2.45, 1.80, .36, 3), (-2.75, 1.10, .30, 3), (-2.6, 1.95, .30, 2)]; FC = [('#6f8dbb', '#f6eee2', '#e4bd62'), ('#c9696b', '#f6eee2', '#f6eee2'), ('#e4bd62', '#f6eee2', '#b9687f'), ('#6fa58a', '#f6eee2', '#f6eee2')]
def fan(x, z, r, k):
    m = 44; a = np.arange(m * 2) * PI / m; rr = np.array([.07, .36, .361, .70, .701, 1.0]) * r; fold = np.where(np.arange(m * 2) % 2, 1, -1); c = [lin(c) for c in FC[k]]; cols = [c[2], c[2], c[1], c[1], c[0], c[0]]; V, C = [], []
    for q, cc in zip(rr, cols): V.append(np.stack([np.cos(a) * q, -.030 + fold * q * .036, np.sin(a) * q], -1)); C.append(np.tile(cc, (m * 2, 1)))
    i = np.arange(m * 2); j = (i + 1) % (m * 2); F = np.concatenate([np.stack([s * m * 2 + i, s * m * 2 + j, (s + 1) * m * 2 + j, (s + 1) * m * 2 + i], -1) for s in range(5)]); o = raw('fan', np.concatenate(V), F, mat('fan', None, rough=.8, sheen=.2), np.concatenate(C)); o.data.polygons.foreach_set('use_smooth', [False] * len(F)); o.location = (x, BACK - .03, z); v, t, nn, _ = ball((x, BACK - .085, z), (r * .10, .02, r * .10), None, (48, 24)); raw('boss', v, t, mat('boss', '#e4bd62', rough=.4, coat=.3), None, nn)
DROP = .16 if shot == 5 else .30; TOPZ = 1.92 if shot == 5 else 1.66
for x, z, r, k in FANS: fan(x, z - DROP, r, k)
BC = ['#c9696b', '#e4bd62', '#6fa58a', '#f6eee2', '#6f8dbb', '#b98ac0']
for y, z0, sag, x0, x1 in ((BACK - .22, TOPZ, .16, -3.4, -.1), (BACK - .22, TOPZ, .16, -.1, 3.2)):
    N = 13; X = np.linspace(x0, x1, N * 2 + 1); Z = z0 - sag * (1 - ((X - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2); P = np.stack([X, 0 * X + y, Z], -1); mesh('cord', tube(P, .004, 2), P.min(0) - .02, P.max(0) + .02, .005, mat('cord', '#f6eee2', rough=.8))
    for i in range(N): a, b = P[2 * i] + A(.012, 0, 0), P[2 * i + 2] - A(.012, 0, 0); o = raw('flag', np.stack([a, b, (a + b) / 2 - A(0, .012, .215)]), [[0, 1, 2]], M_cloth('flag%d' % (i % 6), BC[i % 6])); k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = .004
def bunch(x, y, z, k=1.0, s=1, seed=0):
    q = np.random.default_rng(seed)
    for i, (dx, dy, dz) in enumerate(((0, -.10, 0), (.20, 0, .10), (-.19, .02, .12), (.04, .04, .25), (.23, .06, -.14), (-.20, .05, -.14))): balloon(A(x + s * dx * k, y + dy, z + dz * k), .125 * k * q.uniform(.92, 1.08), ['#c9696b', '#f4ebe0', '#e8a7a0', '#c9696b', '#f4ebe0', '#e4bd62'][i], None, q.uniform(-.25, .25))
def confetti(k, x, y): 
    v, f, c = [], [], []
    for i in range(k): a = np.arange(8) * PI / 4; r = g.uniform(.009, .017); o = A(g.uniform(*x), g.uniform(*y), .0012); v.append(o + np.stack([np.cos(a) * r, np.sin(a) * r, 0 * a], -1)); f.append(np.arange(8) + i * 8); c.append(np.tile(lin(BC[i % 6]), (8, 1)))
    raw('confetti', np.concatenate(v), np.array(f), mat('confetti', None, rough=.7), np.concatenate(c))
def stage(x0, x1, y0=.36, y1=1.75, h=.15):
    m = mat('board', '#e0bb8b', rough=.5); k = int(round((x1 - x0) / .16)); w = (x1 - x0) / k
    for i in range(k): box((x0 + w * (i + .5), (y0 + y1) / 2, h - .012), (w / 2 - .0015, (y1 - y0) / 2, .012), mat('board%d' % (i % 3), ['#dfba8a', '#d9b181', '#e4c194'][i % 3], rough=.5), .004)
    box(((x0 + x1) / 2, (y0 + y1) / 2, h / 2 - .014), ((x1 - x0) / 2 - .012, (y1 - y0) / 2 - .012, h / 2 - .012), mat('front', '#f3e3cd', rough=.6)); e = mat('bulb', '#ffe6a8', rough=.3, emit=1.6)
    for x in np.arange(x0 + .08, x1, .16): v, t, nn, _ = ball((x, y0 + .004, h * .47), (.017,) * 3, None, (24, 12)); raw('bulb', v, t, e, None, nn)
    return h
def table(x, y):
    top = .46; f = lambda P: (lambda a, r, z: smax(r - .27 - (.018 * np.cos(11 * a) + .022) * np.clip((top - z) / top, 0, 1) * ss(top, top - .10, z) - .02 * np.clip((top - z) / top, 0, 1), np.maximum(z - top, .004 - z), .012) * .7)(np.arctan2(P[:, 1] - y, P[:, 0] - x), np.hypot(P[:, 0] - x, P[:, 1] - y), P[:, 2]); mesh('tcloth', f, (x - .36, y - .36, -.01), (x + .36, y + .36, top + .02), .006, M_cloth('tcloth', '#f4ebdf'), soft=.004)
    lathe('plate', [(0, 0), (.10, 0), (.175, .012), (.178, .016), (.10, .008), (0, .008)], mat('plate', '#f8f4ec', rough=.2, coat=.4), 96, (x - .02, y - .04, top)); cr = mat('cream', '#f7e9dc', rough=.4, sss=.2)
    for r, z, h, c in ((.125, .010, .085, '#e9b7bd'), (.080, .095, .070, '#f7e9dc')):
        o = (x - .02, y - .04, top + z); lathe('cake', [(0, 0), (r - .008, 0), (r, .008), (r, h - .012), (r - .012, h), (0, h)], mat('cake' + c, c, rough=.45, sss=.2), 96, o); mesh('drip', lambda P: (lambda a, R: smax(np.abs(R - r) - .009, np.abs(P[:, 2] - o[2] - h + .010) - .013 - .008 * np.cos(9 * a), .008) * .7)(np.arctan2(P[:, 1] - o[1], P[:, 0] - o[0]), np.hypot(P[:, 0] - o[0], P[:, 1] - o[1])), (o[0] - r - .03, o[1] - r - .03, o[2] + h - .05), (o[0] + r + .03, o[1] + r + .03, o[2] + h + .02), .0032, mat('drip' + c, '#fdf6ec' if c != '#f7e9dc' else '#c9696b', rough=.3, sss=.2, coat=.3))
    for i in range(5): a = i * 2 * PI / 5 + .3; b = A(x - .02 + np.cos(a) * .045, y - .04 + np.sin(a) * .045, top + .165); mesh('candle', cap(b, b + A(0, 0, .05), .0055), b - .02, b + A(.02, .02, .07), .002, mat('candle%d' % (i % 3), ['#6f8dbb', '#e4bd62', '#6fa58a'][i % 3], rough=.5)); v, t, nn, _ = ball(b + A(0, 0, .069), (.0055, .0055, .012), None, (20, 12)); raw('flame', v, t, mat('flame', '#ffd27a', emit=4), None, nn)
def note(c, s, col, two=False, r=0):
    Q = rot(0, r, 0); hd = lambda x: ell((x, 0, 0), (.020, .008, .015), rot(0, -22, 0)); L = [hd(0), (cap((.0175, 0, .004), (.0175, 0, .085), .0034), .002)]
    if two: L += [hd(.058), (cap((.0755, 0, .004), (.0755, 0, .100), .0034), .002), (rbox((.0465, 0, .090), (.0305, .0040, .0068), .002, rot(0, -14.5, 0)), .002)]
    else: L += [(tube([(.0175, 0, .085), (.030, 0, .066), (.043, 0, .056), (.039, 0, .036)], [.0040, .0052, .0046, .0018], 8), .003)]
    f = uni(*L); o = A(*c); mesh('note', lambda P: f(((P - o) @ Q) / s) * s, o - .13 * s, o + .13 * s, .0020 * s, mat('note' + col, col, rough=.35, coat=.4))
def lights(k=1.0): area((-2.6, -3.6, 3.4), (0, 0, .6), 1.8, 185 * k, '#fff0df'); area((3.2, -3.0, 1.8), (0, 0, .6), 2.8, 62 * k, '#ffe6dc'); area((1.6, 1.3, 3.0), (0, 0, .6), 1.4, 46 * k, '#eef2ff'); area((0, -.6, 4.4), (0, .8, .6), 4.0, 95 * k, '#fff6ec')
def streamers(a, b, up=0):
    """a: Liz's raised hand, b: Steve's raised hand; the paper flies up and over"""
    w = .019; coil('s1', [a, a + A(.02, -.02, .15), a + A(.15, -.02, .33 + up), a + A(.42, 0, .40 + up), a + A(.70, .02, .27 + up)], .012, 9, w, '#c9545a', r1=.052); coil('s2', [b, b + A(-.03, -.05, .12), b + A(-.17, -.07, .24 + up), b + A(-.42, -.07, .31 + up), b + A(-.72, -.04, .16 + up)], .012, 9, w, '#e4b04a', r1=.050); coil('s3', [b + A(.01, -.01, 0), b + A(.07, -.05, .13), b + A(.20, -.07, .23 + up), b + A(.42, -.07, .16 + up)], .010, 6, w * .9, '#5f86b8', r1=.042)
confetti(260 if shot == 5 else 120, (-2.6, 2.6), (-1.6, 1.0))
HAND = A(.274, -.108, .835)
if shot == 1: put('liz', DIR, (-.42, 0, 0), 4); put('steve', DIR, (.42, 0, 0), -4); a = A(-.42 + .278, -.105, .81); b = A(.42 - .278, -.105, .81); streamers(a, b); bunch(1.25, .9, .72, 1.0, 1, 3); cam = ((0, -4.6, .92), (0, 0, .665), 17.6, 1.0, (0, -.1, .7))
if shot == 2: put('sam_drink', DIR, (-.02, 0, 0), 4); table(.66, .95); bunch(-.80, .9, .98, 1.0, 1, 4); cam = ((.0, -4.2, .84), (0, 0, .61), 13.2, .8, (0, -.1, .7))
if shot == 3: h = stage(-1.9, 1.9, -.42, 1.7); put('clown1', DIR, (-.40, 0, h), 2); put('clown2', DIR, (.42, .02, h), -2); bunch(-1.55, .9, 1.15, 1.0, 1, 6); bunch(1.60, .9, 1.05, 1.0, -1, 7); cam = ((0, -4.8, 1.0), (0, 0, .665), 16.8, 1.0, (0, -.1, .8))
if shot == 4: h = stage(-1.6, 1.0, -.35, 1.7, .12); put('sue', DIR, (-.02, 0, h), 3); table(1.35, .9); note((-.52, -.05, .80 + h), 1.25, '#5f86b8', True, 6); note((-.36, -.12, 1.00 + h), 1.15, '#c9696b', False, -8); note((-.62, -.02, 1.07 + h), 1.1, '#d9a441', False, 10); cam = ((-.02, -4.7, 1.0), (-.10, 0, .735), 15.4, 1.0, (0, -.1, .8))
if shot == 5:
    h = stage(-.46, 1.90, .42, 1.7); put('liz', DIR, (-1.47, -.02, 0), 8); put('steve', DIR, (-.80, .05, 0), -4); a = A(-1.47 + .285, -.09, .81); b = A(-.80 - .285, -.06, .81); streamers(a, b, .02); put('sam_drink', DIR, (-.33, -.42, 0), 6); put('clown1', DIR, (.06, .82, h), 0); put('clown2', DIR, (.78, .86, h), 0); put('sue', DIR, (1.27, .80, h), -4); put('tony_clap', DIR, (.36, -.44, 0), 12); put('mary', DIR, (1.36, -.30, 0), -52)
    note((1.02, .70, 1.06 + h), 1.2, '#5f86b8', True, 6); note((1.14, .66, 1.22 + h), 1.1, '#c9696b', False, -8); bunch(-1.98, .9, .80, 1.05, 1, 3); table(2.05, .75); cam = ((0, -6.4, 1.42), (0, 0, .775), 19.2, 2.0, (0, -.1, .8))
lights(); camera(cam[0], cam[1], cam[2], (0, 0), fstop=cam[3], focus=cam[4]); print('built', round(time.time() - t0), flush=True); render(out, W, HH, n, th, exposure=float(os.environ.get('EXP', -.12)), crop=[float(x) for x in os.environ['CROP'].split(',')] if 'CROP' in os.environ else None); print('done', round(time.time() - t0))
