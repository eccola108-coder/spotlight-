"""The toys in the shop window (task 2): soldier, aeroplane, doll, rocking horse, ball, train, jack-in-the-box. The teddy bear comes from kids.py.
python window_toys.py preview <out> [names] | python window_toys.py make <out.npz>
Every toy stands on z = 0, its middle is in the origin, it is up to .76 high and looks to -y. Only the soft shade in the folds is baked, the page lights them."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import toys

class P_: pass
_box, _tube = box, tube
def box(size, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.03, seg=None, **k): return _box(size, mat, loc, rot, bevel, seg or (1 if min(size) < .05 else 2), **k)          # small parts need no fine edges
def pal():
    p = P_(); W = lambda a, b, g=.55: M(a, b, 'clay', 1, gloss=g); p.red = W('#9c2733', '#cb4a53'); p.green = W('#245a45', '#458a6a'); p.cream = W('#e6d8bd', '#fff6e4', .4); p.mand = W('#cf7430', '#f3a65c'); p.blue = W('#33597f', '#6592b8'); p.navy = W('#26324f', '#465680'); p.black = W('#25222b', '#474350', .7)
    p.gold = M('#b98a3c', '#f0cd85', 'clay', 1, gloss=.85); p.oak = M('#7d4f30', '#b8834f', 'wood', 1.6, gloss=.3); p.pale = M('#cfa877', '#ecd0a2', 'wood', 1.6, gloss=.25); p.skin = W('#e2ad86', '#f6cfa9', .3); p.cloth = M('#eec39e', '#fbdcbc', 'felt', 2, sheen=.4); p.blush = M('#d8776a', '#eb978a', 'felt', 2, sheen=.4); p.dark = W('#241a1e', '#3a2c30', .85); p.white = W('#f2ebdf', '#ffffff', .5)
    p.fred = M('#97283a', '#c94c58', 'felt', 2, sheen=.6); p.fgreen = M('#27604a', '#4b9472', 'felt', 2, sheen=.6); p.fcream = M('#e6d9c0', '#fff8ea', 'felt', 2, sheen=.5); p.fur = M('#1d1c24', '#3d3a48', 'felt', 3, sheen=.9); p.ginger = M('#8e451c', '#cd7a3a', 'knit', 3, sheen=.5); p.mane = M('#5a3522', '#8f5d3d', 'knit', 3, sheen=.5); p.horse = M('#d9cfc0', '#fbf5ea', 'clay', 1, gloss=.35); p.dapple = M('#b3a899', '#cdc3b4', 'clay', 1, gloss=.35); return p

def blend(objs, mat, vox=.009, it=6, keep=.35):
    """several bodies melt into one smooth shape, as if it were made of clay"""
    bpy.context.view_layer.update(); bm = bmesh.new()
    for o in objs:
        me = o.data.copy(); me.transform(o.matrix_world); bm.from_mesh(me); bpy.data.objects.remove(o)
    bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); me.materials.clear(); inv = toys._par_().inverted(); me.transform(inv); o = obj(me, mat, smooth=180)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = it; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = keep; return o
def spots(o, mat, L):
    """flat round spots that lie on the skin, on both sides"""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); t = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); e.to_mesh_clear()
    for s in (-1, 1):
        for x, z, r in L:
            P = []
            for k in (0, .55, 1):
                row = []
                for i in range(12): a = 6.2832*i/12; q = r*k*(1+.12*math.sin(3*a+x*90)); h = t.ray_cast(Vector((x+q*math.cos(a), s, z+q*math.sin(a))), Vector((0, -s, 0))); row.append((h[0]+h[1]*(.0016 if k < 1 else -.0006)) if h[0] else Vector((x, 0, z)))
                P.append(row)
            g = grid_surface(P, mat, False, True); g['look'] = (0, s, 0)
def disc(r, mat, loc, rot=(90, 0, 0), h=.006, n=20): return cyl(r, h, mat, loc, rot, n=n, bevel=.002)
def curve(K, n=30, closed=False):
    """a smooth line through points"""
    K = [Vector(k) for k in K]; K = [K[0]*2-K[1]]+K+[K[-1]*2-K[-2]]; o = []
    for i in range(1, len(K)-2):
        a, b, c, d = K[i-1:i+3]
        for j in range(8): t = j/8; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(K[-2]); return [at(o, i/(n-1))[0] for i in range(n)]
def wheel(p, r, w, loc, rim, spokes=6, n=22):
    """a wheel that looks to -y"""
    with G(loc, (90, 0, 0)):
        torus(r*.86, r*.17, rim, (0, 0, 0), n=n, m=6, sc=(1, 1, w/(r*.34))); cyl(r*.26, w*1.25, p.gold, (0, 0, -w*.62), n=14, bevel=.004); cyl(r*.80, w*.25, p.dark, (0, 0, -w*.12), n=n, bevel=.002)
        for i in range(spokes): a = 180*i/(spokes/2); box((r*1.62, r*.16, w*.62), rim, (0, 0, 0), (0, 0, a), bevel=.004, seg=1) if i < spokes/2 else None
def eyes(p, x, y, z, r=.016, look=0, white=True):
    for s in (-1, 1): ball(r, p.dark, (s*x, y, z), (1, .55, 1.25), 12); white and ball(r*.34, p.white, (s*x-.35*r+look, y-r*.50, z+r*.50), (1, .6, 1), 8)

def loops(mat, loc, s, rot=(0, 0, 0), n=13):
    """a bow without tails"""
    with G(loc, rot, s):
        for sg in (-1, 1): o = grid_surface([[(sg*(.02+.17*(.5-.5*math.cos(6.2832*t))), v-.03, .125*math.sin(6.2832*t)*(1-.12*math.cos(6.2832*t))+.035*(.5-.5*math.cos(6.2832*t))) for v in ((-1, 1) if n < 12 else (-1, 0, 1)) for v in [v*(.040+.040*math.sin(math.pi*t))]] for t in np.linspace(0, 1, n)], mat, smooth=180); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .022; md.offset = 0
        ball(.052, mat, (0, -.045, 0), (1, .8, 1.15), 10)

def t_soldier(p):
    """a wooden guard with a tall hat"""
    cyl(.165, .030, p.green, (0, 0, 0), n=36, bevel=.008); torus(.160, .006, p.gold, (0, 0, .030), n=36, m=6)
    for s in (-1, 1):
        x = s*.048; lathe([(0, 0), (.043, 0), (.045, .012), (.040, .03), (.040, .085), (.044, .092), (0, .095)], p.black, (x, 0, .03), n=18); ball(.040, p.black, (x, -.026, .048), (.95, 1.25, .62), 14); lathe([(.037, 0), (.041, .13), (0, .14)], p.white, (x, 0, .12), n=18); box((.008, .012, .14), p.gold, (x+s*.037, 0, .185), bevel=.002, seg=1)
    lathe([(0, 0), (.098, 0), (.108, .012), (.106, .035), (.096, .06), (.104, .15), (.108, .185), (.095, .212), (.050, .226), (0, .228)], p.red, (0, 0, .232), n=36, sc=(1, .82, 1), smooth=60)
    torus(.099, .012, p.white, (0, 0, .292), n=36, m=6, sc=(1.0, .83, 1.0)); box((.036, .012, .034), p.gold, (0, -.086, .292), bevel=.005)
    for s in (-1, 1): q = curve([(s*.082, -.055, .435), (s*.045, -.090, .385), (0, -.094, .340), (-s*.045, -.084, .300)], 14); tube(q, .013, p.white, 6, flat=.35)
    for z in (.335, .372, .409): ball(.0095, p.gold, (0, -.098+.03*max(0, z-.38), z), n=10)
    for s in (-1, 1):                                                                                                # arms, gold shoulders with a fringe
        q = curve([(s*.100, 0, .425), (s*.137, -.004, .37), (s*.142, -.014, .30), (s*.130, -.030, .245)], 14); tube(q, .031, p.red, 12, rad=lambda t: 1-.12*t); torus(.027, .008, p.gold, (s*.133, -.026, .258), (12, 0, 0), 18, 6); ball(.029, p.white, (s*.130, -.032, .226), (.9, .9, 1.15), 14)
        lathe([(0, .012), (.030, .010), (.046, 0), (.046, -.008), (0, -.010)], p.gold, (s*.112, 0, .447), (0, s*14, 0), n=22)
        for i in range(11): a = 6.2832*i/11; lathe([(.0058, 0), (.0045, -.026), (0, -.028)], p.gold, (s*.114+.041*math.cos(a), .041*math.sin(a), .438-s*.010*math.cos(a)), n=5)
    cyl(.034, .03, p.skin, (0, 0, .448), n=16); torus(.044, .013, p.gold, (0, 0, .462), n=26, m=7)
    lathe([(0, 0), (.045, .002), (.068, .020), (.076, .055), (.074, .095), (.066, .12), (0, .125)], p.skin, (0, 0, .466), n=32, sc=(1, .95, 1), smooth=180); eyes(p, .027, -.071, .542, .0105); ball(.013, p.skin, (0, -.078, .522), (.9, 1, 1), 12)
    for s in (-1, 1): ball(.0155, p.blush, (s*.045, -.058, .513), (1, .45, .85), 12); q = curve([(0, -.076, .510), (s*.018, -.078, .504), (s*.036, -.070, .507), (s*.046, -.062, .520)], 10); tube(q, .0085, p.dark, 7, rad=lambda t: 1.05-.75*t); q = curve([(s*.018, -.074, .563), (s*.028, -.073, .568), (s*.038, -.066, .563)], 6); tube(q, .0035, p.dark, 5)
    tube(curve([(-.014, -.074, .491), (0, -.077, .487), (.014, -.074, .491)], 8), .0040, p.fred, 5)
    rg = random.Random(3); h = lathe([(.068, .566), (.086, .580), (.094, .62), (.098, .67), (.094, .715), (.074, .752), (.040, .768), (0, .772)], p.fur, n=34, smooth=180)                         # bearskin hat
    for v in h.data.vertices: v.co *= 1; v.co += Vector(mn.noise_vector(v.co*38))*.0065
    q = [(.0815*math.cos(a), -.002-.066*max(0, math.sin(a))**.9, .584-.112*max(0, math.sin(a))**1.25) for a in np.linspace(0, math.pi, 22)]; tube(q, .0060, p.gold, 6)
    lathe([(0, 0), (.011, .010), (.0135, .05), (.009, .095), (0, .105)], p.fred, (.070, -.055, .655), (14, 10, 0), n=12); ball(.013, p.gold, (.068, -.062, .652), n=10)
    with G((0, -.094, .652), (6, 0, 0)): toys.bevstar(.027, .010, p.gold, .5)

def t_plane(p):
    """a wooden aeroplane on a stand"""
    cyl(.135, .026, p.oak, (0, .02, 0), n=36, bevel=.007); torus(.130, .005, p.gold, (0, .02, .026), n=36, m=6); tube(curve([(0, .02, .02), (0, .03, .12), (0, .05, .25)], 10), .0125, p.oak, 9); torus(.017, .006, p.gold, (0, .02, .032), n=16, m=6)
    with G((0, .0, .39), (-13, 0, -27), 1.03):                                                                          # the nose looks to -y
        body = [(0, -.262), (.042, -.258), (.070, -.235), (.081, -.19), (.084, -.10), (.080, .0), (.066, .13), (.045, .26), (.026, .335), (.014, .355), (0, .358)]; lathe(body, p.red, (0, 0, 0), (-90, 0, 0), n=34, smooth=60)
        lathe([(.0712, -.236), (.0815, -.205), (.0862, -.165), (.0862, -.150), (.082, -.148)], p.cream, (0, 0, 0), (-90, 0, 0), n=34, smooth=60); lathe([(.074, .075), (.0705, .105), (.0655, .137), (.062, .137)], p.cream, (0, 0, 0), (-90, 0, 0), n=34, smooth=60)
        cyl(.030, .030, p.gold, (0, -.262, 0), (90, 0, 0), n=20, bevel=.006); ball(.021, p.gold, (0, -.298, 0), (1, 1.1, 1), 14)
        for a in (35, 215):                                                                                          # propeller
            with G((0, -.283, 0), (0, a, 0)): P = [[(w*math.cos(b), .005*math.sin(b)+.012*math.cos(b)*(1-t*.5), .012+.165*t) for b in np.linspace(0, 6.2832, 9)[:-1]] for t, w in ((0, .010), (.2, .016), (.5, .024), (.8, .025), (.95, .017), (1, .006))]; grid_surface(P, p.pale, False, True)
        def wing(L, c, th, mat, tip, loc, n=17):
            P = []
            for i in range(n):
                u = -1+2*i/(n-1); k = (1-abs(u)**5)**.5 if abs(u) < 1 else .02; k = max(k, .05); P.append([(u*L/2, c*k*(.5*math.cos(a))+c*.06*(1-k), th*(.35+.65*k)*math.sin(a)*(1+.35*math.cos(a+3.14159))+.018*u*u) for a in np.linspace(0, 6.2832, 15)[:-1]])
            i0 = round((n-1)*.14); m_ = n-1-i0
            for a, b, m in ((0, i0, tip), (i0, m_, mat), (m_, n-1, tip)): grid_surface(P[a:b+1], m, False, True).location = loc
        wing(.80, .185, .017, p.cream, p.mand, (0, -.085, -.050)); wing(.74, .165, .015, p.cream, p.mand, (0, -.100, .135))
        for s in (-1, 1):
            for y in (-.15, -.045): tube([(s*.255, y, -.045), (s*.245, y-.012, .135)], .0068, p.oak, 7)
            tube([(s*.050, -.14, .06), (s*.095, -.145, .135)], .0062, p.oak, 7); tube([(s*.050, -.05, .06), (s*.095, -.055, .135)], .0062, p.oak, 7)
            with G((s*.285, -.0965, .1545), (0, 0, 0)): flat = toys.flat(toys.ngon(.036, 10, 0, .48), p.red, (0, 0, 0), (-90, 0, 0), .004)
            tube([(s*.038, -.13, -.075), (s*.085, -.14, -.150)], .0078, p.gold, 7)
            with G((s*.098, -.14, -.155), (0, 0, 90)): wheel(p, .046, .030, (0, 0, 0), p.green, 0, 20)
        tube([(-.098, -.14, -.155), (.098, -.14, -.155)], .0065, p.gold, 7); wing(.30, .098, .010, p.cream, p.mand, (0, .305, .016), 13)
        prism([(.225, .02), (.345, .02), (.372, .125), (.350, .150), (.318, .140)], .016, p.green, (.008, 0, 0), (0, 0, 90), bevel=.007)
        lathe([(.034, 0), (.040, .010), (.034, .018), (.028, .010), (.034, 0)], p.oak, (0, .035, .073), n=22); ball(.032, p.dark, (0, .035, .070), (1, 1.15, .35), 14); prism([(-.036, 0), (.036, 0), (.026, .042), (-.026, .042)], .006, M('#a9c6dc', '#e6f4ff', 'clay', 1, gloss=.9), (0, -.018, .072), (-24, 0, 0), bevel=.003)

def t_doll(p):
    """a rag doll with two plaits"""
    for s in (-1, 1): tube([(s*.050, 0, .19), (s*.052, -.004, .10), (s*.052, -.006, .045)], .0235, p.fcream, 12); [torus(.0238, .0052, p.fred, (s*.052, -.005, z), n=18, m=6) for z in (.075, .100, .125)]; ball(.034, p.black, (s*.053, -.022, .026), (.95, 1.45, .78), 16); tube([(s*.053-.028, -.012, .050), (s*.053, -.028, .056), (s*.053+.028, -.012, .050)], .0055, p.black, 6)
    N = 40; wv = lambda a, z: 1+.050*math.sin(9*a)*max(0, min(1, (.36-z)/.22))
    lathe([(0, .175), (.165, .150), (.196, .142), (.201, .150), (.168, .225), (.125, .300), (.086, .360), (.070, .392), (.074, .420), (.078, .450), (.060, .478), (0, .482)], p.fgreen, n=54, sc=(1, .86, 1), smooth=180, wob=wv)
    P = [[((r*(1+.050*math.sin(9*a)))*math.cos(a), .86*(r*(1+.050*math.sin(9*a)))*math.sin(a), z+.0045*math.sin(27*a)*(k == 2)) for k, (r, z) in enumerate(((.190, .166), (.2025, .148), (.2060, .128)))] for a in np.linspace(0, 6.2832, 91)[:-1]]; o = grid_surface(P, p.fcream, cu=True); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .005; md.offset = 0
    P = []                                                                                                           # apron
    for i in range(15): u = -1+2*i/14; a = -math.pi/2+u*.62; P.append([((r*(1+.05*math.sin(9*a))+.006)*math.cos(a)*(.75+.25*t), .86*(r*(1+.05*math.sin(9*a))+.006)*math.sin(a)-.002, z) for t, (r, z) in zip((0, .4, .7, 1), ((.084, .364), (.127, .298), (.160, .240), (.180, .196)))])
    o = grid_surface(P, p.fcream); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .006; md.offset = 0; torus(.076, .010, p.fred, (0, 0, .376), n=36, m=7, sc=(1, .86, 1))

    with G((0, -.150, .232), (-28, 0, 0)): toys.flat(toys.ngon(.022, 10, 0, .5), p.fred, (0, -.004, 0), (0, 0, 0), .004)
    for s in (-1, 1): ball(.036, p.fgreen, (s*.082, 0, .440), (1, .9, .9), 16); tube(curve([(s*.080, 0, .442), (s*.128, -.018, .392), (s*.142, -.060, .345)], 12), .0215, p.cloth, 11, rad=lambda t: 1-.12*t); ball(.0245, p.cloth, (s*.143, -.068, .336), (1, 1.15, 1), 14); torus(.0225, .0055, p.fcream, (s*.110, -.006, .413), (0, s*40, 0), 18, 6)
    torus(.050, .013, p.fcream, (0, -.004, .482), n=28, m=7, wob=.18); cyl(.026, .04, p.cloth, (0, 0, .475), n=14)
    ball(.110, p.cloth, (0, 0, .595), (1.02, .94, .98), 28); eyes(p, .040, -.099, .598, .0150)
    for s in (-1, 1): ball(.021, p.blush, (s*.066, -.080, .566), (1, .42, .8), 14)
    ball(.0085, p.blush, (0, -.109, .578), n=8); tube(curve([(-.026, -.100, .556), (-.012, -.106, .547), (.012, -.106, .547), (.026, -.100, .556)], 12), .0040, p.fred, 6)
    rg = random.Random(5)                                                                                            # hair of thick wool: from the parting to both sides, a fringe, plaits with bows
    for i in range(17):
        t = i/16; y0 = -.060+.150*t
        for s in (-1, 1): z0 = .595+math.sqrt(max(.0001, .112**2-(y0*1.0)**2)); q = curve([(s*.003, y0, z0+.004), (s*.055, y0*1.02-.004, .594+math.sqrt(max(.0004, .117**2-y0**2-.055**2))), (s*.103, y0*.72+.006, .615), (s*.112, .018+.022*(t-.5), .560), (s*.104, .020+.016*(t-.5), .520)], 9); tube(q, .0118, p.ginger, 5)
    for i in range(9): u = -1+2*i/8; q = curve([(u*.012, -.058, .702), (u*.045, -.092, .678), (u*.066, -.101+.018*abs(u), .642+.010*abs(u))], 6); tube(q, .0112, p.ginger, 5)
    ball(.104, p.ginger, (0, .026, .606), (1.02, .92, 1.0), 16)
    for s in (-1, 1):
        for k in range(3):
            q = [(s*(.112+.030*t)+.0125*math.sin(t*19+k*2.094), .004-.028*t+.0125*math.cos(t*19+k*2.094)*.8, .522-.150*t) for t in np.linspace(0, 1, 19)]; tube(q, .0135, p.ginger, 5, rad=lambda t: 1.0-.15*t)
        ball(.021, p.ginger, (s*.143, -.026, .352), (.9, .9, 1.35), 12); loops(p.fred, (s*.142, -.046, .384), .24, (0, s*8, 0), 10)
    loops(p.fred, (0, -.014, .728), .44, (-10, 0, 0))

def t_horse(p):
    """a rocking horse; the head looks to the left"""
    B = [ball(.105, p.horse, (0, 0, .385), (1.55, .92, .98), 24), ball(.098, p.horse, (-.105, 0, .405), (1.0, .92, 1.05), 20), ball(.102, p.horse, (.110, 0, .395), (1.0, .95, 1.0), 20)]
    B.append(tube(curve([(-.105, 0, .43), (-.185, 0, .515), (-.215, 0, .600), (-.225, 0, .650)], 16), .078, p.horse, 14, rad=lambda t: 1.05-.38*t)); B += [ball(.064, p.horse, (-.232, 0, .652), (1.05, .82, 1.0), 18), tube(curve([(-.235, 0, .655), (-.290, 0, .612), (-.332, 0, .572)], 10), .050, p.horse, 14, rad=lambda t: 1.0-.22*t), ball(.041, p.horse, (-.335, 0, .570), (1.05, .95, .95), 16)]
    for sx, sy in ((-1, -1), (-1, 1), (1, -1), (1, 1)): q = curve([(sx*.105, sy*.045, .36), (sx*.150, sy*.062, .27), (sx*.165+(.0 if sx < 0 else .012), sy*.070, .20), (sx*.190, sy*.074, .118)], 14); B.append(tube(q, .046, p.horse, 12, rad=lambda t: 1.0-.42*t+.12*max(0, t-.75)*4))
    skin = blend(B, p.horse, .0088, 7, .22); spots(skin, p.dapple, [(.150, .440, .024), (.188, .392, .018), (.115, .425, .015), (.158, .350, .019), (-.128, .425, .019), (-.166, .478, .015), (-.120, .372, .016), (.205, .440, .013), (-.180, .400, .012)])
    for sx, sy in ((-1, -1), (-1, 1), (1, -1), (1, 1)): lathe([(0, 0), (.036, 0), (.033, .034), (.030, .040), (0, .042)], p.dark, (sx*.192, sy*.074, .083), n=16)
    for s in (-1, 1):
        ball(.024, p.horse, (-.212, s*.036, .722), (.80, .55, 1.65), 14, (s*-16, 8, 0)); ball(.013, p.blush, (-.224, s*.040, .722), (.55, .55, 1.5), 10, (s*-16, 8, 0)); ball(.0125, p.dark, (-.262, s*.0485, .664), (1.1, .6, 1.25), 12); ball(.0042, p.white, (-.266, s*.0555, .669), n=7); ball(.0060, p.dapple, (-.362, s*.0190, .585), (1, .6, 1), 8); tube(curve([(-.372, s*.006, .556), (-.352, s*.034, .552), (-.330, s*.0415, .560)], 8), .0030, p.mane, 5)
    rg = random.Random(2); NK = curve([(-.268, 0, .722), (-.215, 0, .722), (-.168, 0, .670), (-.140, 0, .600), (-.105, 0, .530), (-.060, 0, .495)], 24)                                            # mane and tail of wool
    for i, q in enumerate(NK):
        for s in (-1, 1): L = .080+.03*rg.random(); tube(curve([(q.x, 0, q.z), (q.x+.012, s*.030, q.z+.004), (q.x+.018, s*.056, q.z-L*.45), (q.x+.010+.012*rg.random(), s*.060, q.z-L)], 6), .0118, p.mane, 5, rad=lambda t: 1.1-.65*t)
    for i in range(5): tube(curve([(-.258+.008*i, (i-2)*.009, .725), (-.292, (i-2)*.013, .712), (-.310+.004*i, (i-2)*.016, .672)], 8), .0095, p.mane, 6, rad=lambda t: 1.1-.6*t)
    for i in range(13): a = i*2.4; r = .016*math.sqrt(i/13); tube(curve([(.195, r*math.cos(a), .435+r*math.sin(a)), (.262, 1.6*r*math.cos(a), .440+r*math.sin(a)), (.302+.6*r*math.sin(a), 2.0*r*math.cos(a), .370), (.296+.8*r*math.sin(a), 2.2*r*math.cos(a), .270+.03*rg.random())], 10), .0125, p.mane, 5, rad=lambda t: 1.15-.75*t)
    P = [[(x*(1-.10*abs(math.sin(a))), (.1015+.004)*math.sin(a), .385+(.1075+(.012 if abs(x) > .06 else 0))*math.cos(a)) for x in np.linspace(-.085, .085, 5)] for a in np.linspace(-1.95, 1.95, 19)]; o = grid_surface(P, p.fgreen); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .009; md.offset = 1
    P = [[(x, .062*math.sin(a)*(1-.5*(abs(x)/.078)**3), .494+.028*(abs(x)/.07)**2+.010*math.cos(a)) for x in np.linspace(-.076, .076, 11)] for a in np.linspace(-1.5, 1.5, 11)]; o = grid_surface(P, p.fred); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .020; md.offset = 0; md2 = o.modifiers.new('b', 'BEVEL'); md2.width = .005; md2.segments = 2
    for s in (-1, 1): tube(curve([(.0, s*.066, .49), (.0, s*.112, .42), (.0, s*.118, .33)], 9), .0070, p.fred, 6, flat=.5); torus(.019, .0052, p.gold, (.0, s*.119, .312), (90, 0, 90), 18, 6)
    [tube([(x, .1085*math.sin(a), .385+.1125*math.cos(a)) for a in np.linspace(-1.95, 1.95, 30)], .0062, p.gold, 6) for x in (-.083, .083)]
    torus(.050, .0072, p.fred, (-.292, 0, .612), (0, -48, 0), 26, 7, sc=(1.0, .96, 1)); tube(curve([(-.252, -.0535, .690), (-.262, -.060, .650), (-.262, -.053, .618)], 9), .0062, p.fred, 6); tube(curve([(-.252, .0535, .690), (-.262, .060, .650), (-.262, .053, .618)], 9), .0062, p.fred, 6); [ball(.0095, p.gold, (-.283, s*.050, .612), n=10) for s in (-1, 1)]
    for s in (-1, 1): tube(curve([(-.292, s*.052, .604), (-.210, s*.080, .555), (-.110, s*.060, .545), (-.045, s*.020, .520)], 16), .0050, p.fred, 6)
    for s in (-1, 1):                                                                                                # rockers
        K = [(-.39+.78*t, s*.076, .020+.70*(t-.5)**2*.62) for t in np.linspace(0, 1, 21)]; P = []
        for i, (x, y, z) in enumerate(K): dx = .78*(i/26-.5)*1.0; nx = -dx*.95; P.append([(x+nx*.05*0+u*.0, y+v, z+w) for v, w, u in ((-.0125, 0, 0), (.0125, 0, 0), (.0155, .006, 0), (.0155, .036, 0), (.0125, .042, 0), (-.0125, .042, 0), (-.0155, .036, 0), (-.0155, .006, 0))])
        o = grid_surface(P, p.green, False, True, smooth=50); [ball(.0255, p.gold, (x, s*.076, K[0][2]+.022), n=14) for x in (-.396, .396)]
        [box((.028, .034, .050), p.green, (sx*.192, s*.075, .066), bevel=.006) for sx in (-1, 1)]
    for x in (-.255, 0, .255): z = .020+.434*(x/.78)**2+.020; box((.050, .175, .016), p.red, (x, 0, z+.006), bevel=.005)

def t_ball(p):
    """a big beach ball: eight coloured parts, two round caps"""
    r = .262; m = [p.red, p.cream, p.green, p.cream, p.mand, p.cream, p.blue, p.cream]
    with G((0, 0, r), (52, 14, 0)):
        for s in range(8):
            P = []
            for i in range(11):
                u = i/10; a = 6.2832*(s+u)/8; q = r*(1-.018*(1-min(1, min(u, 1-u)*7))**2); P.append([(q*math.sin(b)*math.cos(a), q*math.sin(b)*math.sin(a), q*math.cos(b)) for b in np.linspace(.16, math.pi-.16, 23)])
            o = grid_surface(P, m[s]); c = 6.2832*(s+.5)/8; o['look'] = (math.cos(c), math.sin(c), 0)
        for s in (-1, 1): lathe([(r*1.004*math.sin(b), s*r*1.004*math.cos(b)) for b in (0, .06, .12, .17, .195, .20)]+[(r*.985*math.sin(.205), s*r*.985*math.cos(.205))], p.gold, n=30, smooth=180)

def t_train(p):
    """an engine and a wagon with letter blocks; it goes to the left"""
    def wheels(xs, r, y, rim): [wheel(p, r, .030, (x, s*y, r), rim if s < 0 else rim, 6) for x in xs for s in (-1, 1)]
    with G((-.20, 0, 0)):
        box((.50, .165, .032), p.black, (.0, 0, .105), bevel=.010); box((.52, .185, .014), p.red, (.0, 0, .127), bevel=.006); wheels((-.115, .015), .062, .098, p.red); wheels((.165,), .085, .098, p.red); wheels((-.215,), .040, .092, p.red)
        for s in (-1, 1): box((.300, .010, .017), p.gold, (.030, s*.120, .072), (0, 5, 0), bevel=.004); [ball(.011, p.gold, (x, s*.124, z), n=10) for x, z in ((-.115, .062), (.015, .070), (.165, .088))]
        lathe([(0, 0), (.080, 0), (.086, .006), (.086, .320), (.080, .326), (0, .326)], p.green, (-.225, 0, .222), (0, 90, 0), n=36); [torus(.0865, .0062, p.gold, (x, 0, .222), (0, 90, 0), 34, 6) for x in (-.120, -.010, .075)]
        lathe([(0, 0), (.062, .002), (.088, .010), (.091, .020), (.091, .052), (0, .052)], p.black, (-.262, 0, .222), (0, 90, 0), n=36); torus(.060, .0068, p.gold, (-.263, 0, .222), (0, 90, 0), 30, 7); ball(.018, p.gold, (-.268, 0, .222), (.6, 1, 1), 14)
        lathe([(0, 0), (.024, 0), (.024, .010), (.036, .018), (.036, .030), (0, .030)], p.gold, (-.262, 0, .340), (0, -90, 0), n=22); ball(.030, M('#ffd28a', '#fff0c8', 'clay', 1, gloss=.8, emit=.9, col='#ffd890'), (-.288, 0, .340), (.35, 1, 1), 16); box((.03, .02, .03), p.black, (-.262, 0, .312), bevel=.005)
        lathe([(0, 0), (.036, 0), (.029, .020), (.027, .085), (.040, .125), (.056, .150), (.056, .162), (.044, .164), (.036, .150), (0, .146)], p.black, (-.165, 0, .300), n=28); torus(.053, .0068, p.gold, (-.165, 0, .458), n=28, m=7)
        lathe([(0, 0), (.034, 0), (.034, .012), (.030, .030), (.018, .050), (0, .056)], p.gold, (-.060, 0, .302), n=24); lathe([(0, 0), (.016, 0), (.016, .020), (.024, .026), (.020, .044), (0, .050)], p.gold, (.030, 0, .304), n=18)
        for s in (-1, 1): box((.170, .016, .175), p.red, (.175, s*.092, .222), bevel=.005); [box((.022, .016, .150), p.red, (x, s*.092, .370), bevel=.004) for x in (.101, .249)]; box((.170, .016, .026), p.red, (.175, s*.092, .432), bevel=.005); box((.135, .006, .100), p.cream, (.175, s*.1010, .222), bevel=.002, seg=1); torus(.032, .0055, p.gold, (.175, s*.1045, .222), (90, 0, 0), 24, 6); box((.130, .010, .010), p.gold, (.175, s*.096, .312), bevel=.003, seg=1)
        box((.016, .185, .30), p.red, (.098, 0, .285), bevel=.005); box((.016, .185, .175), p.red, (.252, 0, .222), bevel=.005)
        P = [[(x, .122*math.sin(a), .425+.040*math.cos(a)) for x in (.070, .078, .272, .280)] for a in np.linspace(-1.5, 1.5, 15)]; o = grid_surface(P, p.cream, smooth=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .018; md.offset = 0
        for i in range(5): u = -1+.5*i; tube([(-.262, u*.042, .110), (-.320, u*.080, .030)], .0085, p.red, 7)
        tube([(-.322, -.086, .028), (-.330, 0, .026), (-.322, .086, .028)], .0095, p.red, 7); box((.022, .19, .030), p.red, (-.262, 0, .108), bevel=.006); [cyl(.014, .020, p.gold, (-.292, s*.066, .118), (0, 90, 0), n=14) for s in (-1, 1)]
    tube([(.05, 0, .100), (.115, 0, .100)], .010, p.gold, 7)
    with G((.285, 0, 0)):
        box((.300, .165, .026), p.black, (0, 0, .100), bevel=.008); wheels((-.090, .090), .056, .096, p.green)
        for s in (-1, 1): box((.310, .016, .112), p.mand, (0, s*.088, .170), bevel=.006); box((.290, .006, .012), p.gold, (0, s*.097, .205), bevel=.003, seg=1); [box((.012, .011, .108), p.gold, (x, s*.096, .170), bevel=.003, seg=1) for x in (-.085, 0, .085)]; box((.016, .190, .112), p.mand, (s*.149, 0, .170), bevel=.006)
        for x, y, z, rz, m, c in ((-.092, -.018, .218, 8, p.red, 'A'), (.0, -.022, .222, -10, p.cream, 'B'), (.092, -.016, .218, 6, p.blue, 'C'), (-.040, -.012, .306, 16, p.green, 'D'), (.052, .010, .304, -14, p.mand, 'E')):
            with G((x, y, z), (0, 0, rz)): box((.082, .082, .082), m, (0, 0, 0), bevel=.008); letter(c, .066, p.gold if m is p.cream else p.cream, (0, -.0412, 0))


def letter(c, h, mat, loc, deep=.004):
    """a letter that looks to -y"""
    f = bpy.data.fonts.load(os.environ.get('FONT', 'playpen700.ttf'), check_existing=True); cu = bpy.data.curves.new('t', 'FONT'); cu.body = c; cu.font = f; cu.size = h*1.36; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = deep; cu.resolution_u = 2
    t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear()
    v = np.array([v.co for v in me.vertices]); m = (v.min(0)+v.max(0))/2; me.transform(Matrix.Translation((-m[0], -m[1], 0))); return obj(me, mat, loc, (90, 0, 0), smooth=35)

def t_jack(p):
    """a jack-in-the-box"""
    w = .345; h = .300; e = .024
    box((w, w, .02), p.blue, (0, 0, .012), bevel=.006)
    for a in (0, 90, 180, 270):
        with G((0, 0, 0), (0, 0, a)):
            box((w-.01, .016, h), p.blue, (0, -w/2+.008, h/2+.004), bevel=.004); d = .098
            toys.flat([(0, -d), (d, 0), (0, d), (-d, 0)], p.mand, (0, -w/2-.0030, h/2+.004), (0, 0, 0), .005); toys.flat(toys.ngon(.050, 10, 0, .48), p.cream, (0, -w/2-.0065, h/2+.004), (0, 0, 0), .005)
            for z in (.016, h-.006): box((w+(.012 if a % 180 == 0 else .004), e, e), p.gold, (0, -w/2+.004, z), bevel=.006, seg=1)
            box((e*.86, e*.86, h), p.gold, (-w/2+.004, -w/2+.004, h/2+.004), bevel=.005, seg=1)
            [toys.flat(toys.ngon(.014, 12), p.cream, (sx*w*.36, -w/2-.0030, h/2+.004+sz*h*.33), (0, 0, 0), .004) for sx in (-1, 1) for sz in (-1, 1)]
    box((w-.03, w-.03, .01), p.dark, (0, 0, h*.62), bevel=.001, seg=1)
    with G((0, w/2+.002, h+.004), (18, 0, 0)): box((w+.010, .016, w*.80), p.blue, (0, .004, w*.40), bevel=.005); toys.flat([(0, -.080), (.080, 0), (0, .080), (-.080, 0)], p.mand, (0, -.0085, w*.42), (0, 0, 0), .005); [box((w+.016, .022, .018), p.gold, (0, .004, z), bevel=.005) for z in (.006, w*.80)]; [box((.018, .022, w*.80), p.gold, (s*(w/2+.002), .004, w*.40), bevel=.005) for s in (-1, 1)]
    cyl(.022, .016, p.gold, (w/2+.002, -.02, h*.55), (0, 90, 0), n=18); tube(curve([(w/2+.01, -.02, h*.55), (w/2+.045, -.02, h*.55), (w/2+.050, -.02, h*.55+.02), (w/2+.050, -.02, h*.55+.062)], 14), .0075, p.gold, 8); tube([(w/2+.048, -.02, h*.55+.062), (w/2+.090, -.02, h*.55+.062)], .0135, p.red, 10)
    q = [((.066-.018*t)*math.cos(t*6.2832*4.2), (.066-.018*t)*math.sin(t*6.2832*4.2), h*.62+(.175)*t) for t in np.linspace(0, 1, 76)]; tube(q, .0085, p.gold, 6)
    with G((0, -.004, .352), (0, 0, 0)):
        lathe([(0, 0), (.060, 0), (.078, .02), (.074, .060), (.050, .098), (0, .104)], p.fred, n=30, smooth=180)
        for k, (R1, z, m) in enumerate(((.112, .096, p.fgreen), (.094, .110, p.fcream))): P = [[(R1*f*math.cos(a), R1*f*math.sin(a), z+(.017*math.sin(10*a+k*1.6))*f*f+dz) for f, dz in ((.30, .004), (.70, .003), (1, -.004))] for a in np.linspace(0, 6.2832, 61)[:-1]]; o = grid_surface(P, m, cu=True); o['sheet'] = 1; md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .007; md.offset = 0
        for s in (-1, 1): q = curve([(s*.060, -.004, .070), (s*.112, -.030, .078), (s*.146, -.050, .128)], 12); tube(q, .021, p.fgreen if s < 0 else p.fred, 10); torus(.022, .008, p.fcream, (s*.139, -.047, .116), (28, s*30, 0), 18, 6); ball(.026, p.white, (s*.151, -.054, .143), (.95, .85, 1.15), 14); ball(.0105, p.white, (s*.131, -.060, .143), n=9)
        ball(.082, p.cloth, (0, 0, .190), (1, .95, 1), 26); eyes(p, .030, -.0745, .202, .0115); ball(.0205, p.red, (0, -.084, .182), n=16)
        for s in (-1, 1): ball(.0165, p.blush, (s*.050, -.060, .170), (1, .42, .85), 12); q = curve([(s*.018, -.0765, .222), (s*.030, -.0745, .229), (s*.042, -.068, .223)], 6); tube(q, .0036, p.dark, 5); [ball(.020, p.ginger, (s*.080, .004+.012*k, .186+.020*k), n=9) for k in range(3)]
        tube(curve([(-.036, -.066, .158), (-.018, -.077, .144), (.018, -.077, .144), (.036, -.066, .158)], 12), .0052, p.fred, 6)
        torus(.071, .0125, p.fcream, (0, .002, .236), (-6, 0, 0), 30, 7, sc=(1, .95, 1))
        for k, (dx, dy, dz, m, bx, bz) in enumerate(((-.128, -.006, .040, p.fgreen, -.150, .268), (.128, -.006, .040, p.fred, .150, .268), (.0, .030, .118, p.fgreen, .010, .366))):                     # hat with three horns and bells
            s = -1 if k == 0 else 1; q = curve([(s*.026*(k < 2), .004, .222), (dx*.36, .006, .305 if k < 2 else .300), (dx*.80, dy, .325 if k < 2 else .335), (bx, dy-.004, bz)] if k < 2 else [(0, .010, .225), (0, .014, .300), (.010, .010, .345), (.026, -.010, .372)], 16); tube(q, .053, m, 12, rad=lambda t: 1.02-.80*t); b = q[-1]; ball(.0165, p.gold, b+Vector((0, -.002, -.010 if k < 2 else .012)), n=12)

ITEMS = dict(soldier=t_soldier, plane=t_plane, doll=t_doll, horse=t_horse, ball=t_ball, train=t_train, jack=t_jack); ORG = {n: (k*2.5, 0, 0) for k, n in enumerate(ITEMS)}
def build(only=None):
    reset(); p = pal()
    for n, f in ITEMS.items():
        if only is None or n in only:
            with G(ORG[n]), using(isl=n): f(p)
    return p
if __name__ == '__main__':
    if sys.argv[1] == 'make': build(); toys.shade(sys.argv[2], ORG, {}, fine=True); sys.exit()
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ITEMS); build(set(names)); world('#5a6fa8', .5); fl = box((60, 30, .1), M('#cfd9e6', '#f6faff', 'clay', .5), (8, 3, -.05)); area((12, 14, 6), (8, 0, 0), (5, 5), 900, '#9cb8ff')
    for n in names:
        o = ORG[n]; a = area((o[0]-1.6, o[1]-3.2, 2.6), (o[0], o[1], .35), (.9, .9), 95, '#ffe6c6'); d, _ = collect('V'); print(n, len(d['co'])//3, flush=True); shot(f'{sys.argv[2]}_{n}.png', (o[0], o[1], .37), {'train': -16, 'horse': -14}.get(n, 0), 6, 2.25, samples=int(os.environ.get('SPP', 24)), res=(520, 460)); bpy.data.objects.remove(a)
