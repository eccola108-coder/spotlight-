"""The food for the festive table (task 7). What can be counted lies there in several pieces, what cannot is one mass in its bowl, dish, bottle or bag.
python food.py preview <out> [names] | python food.py make <out.npz>          (TEX = folder of the detail maps, FONT = playpen700.ttf)
Every thing stands on z = 0, its middle is in the origin, it is up to .42 wide, .36 deep, .44 high and looks to -y."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import toys
from mathutils.bvhtree import BVHTree
from window_toys import curve
from santa_things import pal as pal_, milk
def pal():
    p = pal_(); p.peel = M('#de7a2a', '#ee9240', 'felt', 24, gloss=.45); p.lem = M('#e2b526', '#f6d850', 'clay', 5, gloss=.5); p.pith = M('#efe3ba', '#fffbe6', 'clay', 1, gloss=.2); p.pulp = M('#dcb02c', '#f8dd6a', 'clay', 3, gloss=.7)
    p.tom = M('#a31a1c', '#cf332b', 'clay', 1, gloss=.98); p.leaf = M('#2f6b3c', '#5b9a55', 'felt', 5, gloss=.3); p.leaf2 = M('#477f3e', '#7fb062', 'felt', 5, gloss=.3); p.stalk = M('#33692f', '#62993f', 'clay', 2, gloss=.2)
    p.groove = M('#77501f', '#99692a', 'felt', 5); p.eye = M('#d99a30', '#f3c659', 'clay', 5, gloss=.3); p.eye2 = M('#c39636', '#dfbe60', 'clay', 5, gloss=.3)
    p.sugar = M('#e4e6ea', '#ffffff', 'felt', 8, gloss=.35, sheen=.4); p.china = M('#e8e6e0', '#fbfaf5', 'clay', 1, gloss=.8); p.blue_ = M('#35648c', '#5287ad', 'clay', 1, gloss=.6); p.silver = M('#7f8b97', '#d3dce4', 'clay', 1, gloss=.95)
    p.but = M('#f1d97f', '#faeaa4', 'clay', 1.5, gloss=.3); p.dish = M('#5e8f9b', '#8bb6bd', 'clay', 1, gloss=.7); p.wrap = M('#dfe3e3', '#fbfcfa', 'clay', 3, gloss=.3); p.kraft = M('#a87848', '#c49a6b', 'clay', 3); p.kraft2 = M('#b98957', '#d6ae7e', 'clay', 3)
    p.flour = M('#efe6d8', '#fffcf4', 'felt', 3, sheen=.7); p.wheat = M('#c98a2b', '#edbd58', 'clay', 1, gloss=.2); p.clothr = M('#b02c35', '#cf4b50', 'felt', 5, sheen=.3); p.clothp = M('#dc8f8f', '#eeb0ab', 'felt', 5, sheen=.3); p.clothw = M('#ece4d6', '#fffaf0', 'felt', 5, sheen=.3); p.ink = M('#7c2b2c', '#97403c', 'clay', 1); return p

# ---------- pieces that really touch each other ----------
def tree(objs):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V = []; F = []
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); b = len(V); V += [o.matrix_world@v.co for v in me.vertices]; F += [tuple(i+b for i in f.vertices) for f in me.polygons]; e.to_mesh_clear()
    return V, BVHTree.FromPolygons(V, F)
def parts(*G_): return [o for g in G_ for o in ([g] if g.type == 'MESH' else [c for c in g.children_recursive if c.type == 'MESH'])]
def push(g, d, *to, sink=0.0):
    """moves group g along d until it touches the groups `to`, or the ground if there are none"""
    V, T = tree(parts(g))
    if not to: g.location.z -= min(v.z for v in V)+sink; return
    d = Vector(d).normalized(); W, U = tree(parts(*to)); far = 1.5; best = 9
    for v in V: h = U.ray_cast(v-d*far, d); best = min(best, h[3] if h[0] else 9)
    for v in W: h = T.ray_cast(v, -d); best = min(best, far+h[3] if h[0] else 9)
    g.location += d*(best-far+sink)
def settle(g, *to):
    """the group falls on the others and rolls into the hollow between them, to the lowest place near by"""
    W, U = tree(parts(*to)); V, T = tree(parts(g)); D = Vector((0, 0, -1)); memo = {}
    def drop(x, y):
        if (x, y) not in memo: o = Vector((x*.001, y*.001, 0)); memo[x, y] = min([h[3] for v in V for h in (U.ray_cast(v+o, D),) if h[0]]+[h[3] for v in W for h in (T.ray_cast(v-o, -D),) if h[0]])
        return memo[x, y]
    x = y = 0
    for st in (8, 4, 2, 1):
        while True:
            n = max(((x+a*st, y+b*st) for a in (-1, 0, 1) for b in (-1, 0, 1)), key=lambda q: drop(*q))
            if drop(*n) <= drop(x, y)+1e-6 or max(map(abs, n)) > 40: break
            x, y = n
    g.location += Vector((x*.001, y*.001, -drop(x, y)))
def face(tr, x, z, o): h = tr.ray_cast(Vector((o[0]+x, o[1]-2, z)), Vector((0, 1, 0))); return h[0].y-o[1] if h[0] else 0
def word(s, h, z, on, mat, deep=.005):
    """raised letters that follow the thing they stand on"""
    f = bpy.data.fonts.load(os.environ.get('FONT', 'playpen700.ttf'), check_existing=True); cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = f; cu.size = h*1.36; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = deep/2; cu.resolution_u = 1; cu.space_character = 1.06
    t = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(t); bpy.context.view_layer.update(); me = t.to_mesh().copy(); bpy.data.objects.remove(t); tr = tree(parts(on))[1]; o = toys._par_().translation
    c = [(min(v.co[i] for v in me.vertices)+max(v.co[i] for v in me.vertices))/2 for i in (0, 1)]
    for v in me.vertices: x, y, d = v.co; x -= c[0]; q = z+y-c[1]; v.co = (x, face(tr, x, q, o)-(deep if d > 0 else -.001), q)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=h*.012); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.clear(); q = obj(me, mat, smooth=40); return q
def label(on, w, z0, z1, mat, nx=12, nz=10):
    """a paper label that lies on the front of a bag; its edges go into the cloth"""
    bpy.context.view_layer.update(); tr = tree(parts(on))[1]; o = toys._par_().translation; vs = []; k = 5
    for j in range(nz+1):
        for i in range(nx+1):
            a, b = 2*i/nx-1, 2*j/nz-1; e = max(1, (abs(a)**k+abs(b)**k)**(1/k)); x, z = a/e*w, (z0+z1)/2+b/e*(z1-z0)/2; vs.append((x, face(tr, x, z, o)-(.0045 if 0 < i < nx and 0 < j < nz else -.002), z))
    fs = [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)]
    me = bpy.data.meshes.new('label'); me.from_pydata(vs, [], fs); return obj(me, mat, smooth=60)
def skin(prof, mat, n, m, deep=.016, sc=1, rib=0, k=5):
    """a fruit: its profile made round, little dents in the skin, ribs"""
    P = [(max(0, q.x), q.z) for q in curve([(r, 0, z) for r, z in prof], m)]; P[0] = (0, P[0][1]); P[-1] = (0, P[-1][1]); rg = random.Random(R.random())
    return lathe(P, mat, n=n, sc=sc, smooth=180, wob=lambda a, z: 1-(deep if rg.random() < .36 else 0)+rib*(abs(math.cos(a*k/2))-.6))
def leaf(mat, p, d, L, w, droop=.3, st=6): l = Leaves(); l.add(p, d, (0, 0, 1), L, w, .004, droop, st, 6); return l.done(mat)

# ---------- many ----------
def mandarin(p, r, lf=()):
    s = .86; skin([(0, -.90*r*s), (.30*r, -.97*r*s), (.72*r, -.72*r*s), (r, 0), (.80*r, .64*r*s), (.38*r, .97*r*s), (.13*r, .93*r*s), (0, .86*r*s)], p.peel, 28, 11, .010)
    z = .87*r*s; star(r*.19, p.stalk, (0, 0, z+.003), (90, 0, 0), 5, .5, .35); cyl(r*.055, r*.17, p.stalk, (0, 0, z), n=8, bevel=.001)
    for a, L in lf: a = math.radians(a); leaf(p.leaf, (.004*math.cos(a), .004*math.sin(a), z+.008), (math.cos(a), math.sin(a), .42), L, L*.27, .42)
def pile(p, f, r, C, top):
    g = []
    for (x, y, rx, ry, rz, lf) in C:
        with G((x, y, .1), (rx, ry, rz)) as a: f(p, r, lf)
        push(a, 0); g.append(a)
    x, y, rx, ry, rz, lf = top
    with G((x, y, .6), (rx, ry, rz)) as a: f(p, r, lf)
    settle(a, *g); return g+[a]
def f_tangerines(p):
    r = .0945; e = r*1.155; pile(p, mandarin, r, [(0, -e, 20, 10, 30, ()), (-r, e/2, 14, -22, 100, ((165, .095),)), (r, e/2, 20, 20, 200, ())], (0, 0, 9, -5, 0, ((24, .115), (160, .085))))
def tomato(p, r, lf=()):
    s = .84; skin([(0, -.86*r*s), (.34*r, -.96*r*s), (.78*r, -.66*r*s), (r, .04*r), (.84*r, .66*r*s), (.45*r, .95*r*s), (.16*r, .84*r*s), (0, .74*r*s)], p.tom, 30, 11, 0, rib=.035)
    z = .85*r*s; L = Leaves(); [L.add((0, 0, z), (math.cos(a), math.sin(a), .42), (0, 0, 1), r*.72, r*.12, .004, .75, 4, 5, 1.1) for a in np.arange(5)*1.2566+.3]; L.done(p.leaf2); tube(curve([(0, 0, z-.004), (.002, 0, z+r*.16), (.010, .004, z+r*.34)], 5), r*.062, p.stalk, 7)
def f_tomatoes(p):
    r = .0915; e = r*1.155; w = lambda k: (e*math.sin(math.radians(k)), -e*math.cos(math.radians(k))); pile(p, tomato, r, [(*w(-13), 26, -8, 40, ()), (*w(107), 18, 16, 100, ()), (*w(227), 14, -14, 200, ())], (0, 0, 22, 6, 10, ()))
LEM = [(0, -.107), (.011, -.104), (.018, -.095), (.030, -.085), (.053, -.064), (.068, -.034), (.072, 0), (.068, .034), (.053, .062), (.030, .080), (.017, .086), (.010, .092), (0, .094)]
def lemon(p): skin(LEM, p.lem, 22, 16, .012); cyl(.0075, .006, p.stalk, (0, 0, .091), n=7, bevel=.001)
def f_lemons(p):
    g = []
    for x, y, rx, rz in ((-.098, .066, 84, 66), (.098, .066, 96, -62)):
        with G((x, y, .1), (rx, 0, rz)) as a: lemon(p)
        push(a, 0); g.append(a)
    push(g[1], (-1, 0, 0), g[0]); d = g[1].location.x+g[0].location.x
    for a in g: a.location.x -= d/2
    with G((.0, .055, .6), (78, 0, 98)) as up: lemon(p)
    settle(up, *g)
    with G((0, 0, .1), (-76, 0, 0)) as h:                                                                                    # the cut half, its face to the front
        P = [(r*1.04, z*.94) for r, z in LEM if z <= 0]; skin(P+[(.0735, .003), (.071, .005), (0, .005)], p.lem, 26, 11, .010)
        cyl(.0705, .004, p.pith, (0, 0, .0045), n=30, bevel=.0015); n = 9
        for i in range(n):
            a = 6.2832*i/n; q = [(.011, 0)]+[(.061*math.cos(t), .061*math.sin(t)) for t in (-.245, -.12, 0, .12, .245)]
            with G((0, 0, .0075), (0, 0, math.degrees(a)+8)), G((0, 0, 0), (90, 0, 0)): prism([(x, z) for x, z in q], .005, p.pulp, (0, -.0025, 0), bevel=.0022, seg=1)
    h.rotation_euler = (math.radians(78), 0, 0); push(h, 0); push(h, (0, 1, 0), *g, up)
def pineapple(p, r, h, turn=0):
    """skin of diamonds, each a little cushion with a dark groove round it"""
    n, m = 10, 13; V = []; pr = lambda t: r*(.62+.38*math.sin(math.pi*(.10+.84*t))**.75)*(1 if t < .9 else 1-(t-.9)*1.6)
    def P(i, j, out=0): t = j/m; a = 6.2832*i/n+turn; q = pr(min(1, max(0, t)))+out; return Vector((q*math.cos(a), q*math.sin(a), .008+h*min(1, max(0, t))))
    lathe([(0, 0), (pr(0)*.9, .001)]+[(pr(j/8)-.0015, .008+h*j/8) for j in range(9)]+[(0, .009+h)], p.groove, n=20, smooth=60)
    for mt, w in ((p.eye, 0), (p.eye2, 1)):
        v = []; f = []
        for j in range(m+1):
            for i in range(n):
                if (i+j//2) % 3 == 0 and not w or (i+j//2) % 3 != 0 and w: continue
                u = i+.5*(j % 2); C = [P(u-.5, j), P(u, j-1), P(u+.5, j), P(u, j+1)]; c = sum(C, Vector())/4; o = Vector((c.x, c.y, 0)).normalized(); b = len(v)
                v += [c+(q-c)*.93 for q in C]+[c+(q-c)*.62+o*.0075 for q in C]+[c+o*.0125-Vector((0, 0, .001))]; f += [(b+k, b+(k+1) % 4, b+4+(k+1) % 4, b+4+k) for k in range(4)]+[(b+4+k, b+4+(k+1) % 4, b+8) for k in range(4)]
        obj(mesh(v, f, [(math.atan2(v[k].y, abs(v[k].x))*r, v[k].z) for F in f for k in F]), mt, smooth=60, uv=1)
    for mt, w in ((p.leaf, 0), (p.leaf2, 1)):
        L = Leaves()
        for k, (c, tilt, ln) in enumerate(((8, .95, .080), (7, .55, .120), (6, .25, .150), (3, .07, .165))):
            for i in range(c):
                if (i+k) % 2 != w: continue
                a = 6.2832*(i+.5*(k % 2))/c+k*.4; L.add((r*.30*math.cos(a)*(1-k*.2), r*.30*math.sin(a)*(1-k*.2), h+.002+.004*k), (math.cos(a)*tilt, math.sin(a)*tilt, 1), (-math.cos(a), -math.sin(a), .3), ln, .021, .005, .5*tilt, 3, 4, .8)
        L.done(mt)
def f_pineapples(p):
    with G((-.103, .010, 0), (0, -2, 0)) as a: pineapple(p, .088, .222)
    with G((.103, -.012, 0), (0, 3, 0), (1, 1, .93)) as b: pineapple(p, .088, .222, .3)
    push(a, 0); push(b, 0); push(b, (-1, 0, 0), a); d = b.location.x+a.location.x; a.location.x -= d/2; b.location.x -= d/2

# ---------- much ----------
def mound(p, m, rx, ry, z, h, n=30, k=2.0, bump=.05, seed=1, pw=1.0):
    """a heap: from the rim (rx, ry) up to h, a little uneven"""
    P = []
    for i in range(n):
        a = 6.2832*i/n; c, s = math.cos(a), math.sin(a); q = (abs(c)**k+abs(s)**k)**(-1/k); row = []
        for t in (1, .93, .82, .68, .53, .37, .2, 0): v = Vector((c*q*rx*t, s*q*ry*t, 0)); b = mn.noise(v*22+Vector((seed*5, 0, 0)))+.5*mn.noise(v*48+Vector((0, seed*3, 0))); row.append(v+Vector((0, 0, z+h*(.5+.5*math.cos(math.pi*t**pw))*(1+bump*3*b)+.008*(1-t**6))))
        P.append(row)
    return grid_surface(P, m, cu=True)
def f_sugar(p):
    with G((0, .020, 0)):
        with G((0, 0, 0), (0, 0, 0), (1, .84, 1)) as bowl: lathe([(0, .004), (.088, .004), (.092, 0), (.100, .004), (.102, .014), (.124, .026), (.146, .050), (.157, .080), (.164, .115), (.168, .146)], p.china, n=36, smooth=60)
        with G((0, 0, 0), (0, 0, 0), (1, .84, 1)) as rim: lathe([(.168, .146), (.1735, .149), (.1745, .156), (.170, .160), (.163, .158), (.159, .140)], p.blue_, n=36, smooth=70); lathe([(.1015, .0135), (.1055, .0125), (.1060, .0155), (.1030, .0165)], p.blue_, n=36)
        g = mound(p, p.sugar, .163, .137, .143, .098, seed=2, bump=.06, pw=1.25); word('SUGAR', .054, .091, bowl, p.blue_)
        cubes = []
        for x, y, rx, ry, rz, s in ((-.052, -.040, 26, -24, 28, .020), (.012, -.030, 14, 8, -16, .017), (-.012, .034, -10, -6, 50, .016)):
            with G((x, y, .7), (rx, ry, rz)) as c: box((.043, .043, .043), p.sugar, bevel=.005, seg=1)
            push(c, (0, 0, -1), g, *cubes, sink=s); cubes.append(c)
        with G((.074, -.010, .176), (0, 47, -12)):                                                                                # spoon
            tube([(0, 0, -.02), (0, 0, .06), (0, 0, .115), (0, 0, .150)], .0068, p.silver, 8, rad=lambda t: .85+1.0*max(0, t-.45)**1.0*2.0, flat=.55)
    for x, y, rz in ((.158, -.128, 24), (-.150, -.134, -14)): box((.043, .043, .043), p.sugar, (x, y, .0215), (0, 0, rz), bevel=.005, seg=1)
def f_butter(p):
    with G((0, 0, 0), (0, 0, 0), (1, .80, 1)): lathe([(0, .004), (.092, .004), (.098, 0), (.104, .005), (.094, .016), (.060, .030), (.036, .050), (.040, .076), (.085, .088), (.170, .096), (.200, .108), (.207, .117), (.203, .121), (.194, .116), (.165, .107), (0, .106)], p.dish, n=36, smooth=60)
    with G((.012, .008, .1065), (0, 0, 20)):
        H, W = .134, .132
        with G() as b: box((.200, W, H), p.but, (.055, 0, H/2+.003), bevel=.014, seg=3)
        old = b
        for x, a in ((-.4, 11), (-.5, 27)):
            with G((x, 0, 0), (0, a, 0)) as s: box((.028, W*.98, H*.98), p.but, (0, 0, H/2), bevel=.011, seg=2)
            V, _ = tree(parts(s)); s.location.z += .1072-min(v.z for v in V); d = toys._par_().to_3x3()@Vector((1, 0, 0)); push_(s, d, old); old = s
        X = [(.030, 1.17), (.042, 1.10), (.056, 1.055), (.080, 1.045), (.118, 1.045), (.158, 1.045)]; P = []; n = 32                                                         # paper round the right half, its edge folded open
        for k, (x, e) in enumerate(X):
            row = []
            for i in range(n):
                a = 6.2832*i/n; c, s = math.cos(a), math.sin(a); q = (abs(c)**24+abs(s)**24)**(-1/24); w = (e-1)*(1+(.45*math.sin(5*a+1) if k < 2 else 0))+1; z = s*q*H/2*(w if s > -.55 else 1.02); row.append((x-(.016*math.sin(3*a+.6)+.010*math.sin(7*a) if k < 2 else 0)*(1 if k == 0 else .5), c*q*W/2*(w if s > -.55 else min(w, 1.03)), max(.0005, H/2+.003+z)))
            P.append(row)
        o = grid_surface(P, p.wrap, False, True, smooth=50); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .003; s.offset = 1
        box((.006, W*1.03, H*1.02), p.wrap, (.157, 0, H/2+.004), bevel=.003, seg=1); [prism([(-W*.5, 0), (W*.5, 0), (0, H*.56)], .004, p.wrap, (.1605, 0, H/2+.004+sg*H*.5), (0, 0 if sg < 0 else 180, 90), bevel=.001, seg=1) for sg in (-1, 1)]
        P = []                                                                                                               # one thin stripe
        for i in range(n): a = 6.2832*i/n; c, s = math.cos(a), math.sin(a); q = (abs(c)**24+abs(s)**24)**(-1/24); P.append([(x, c*q*W/2*(1.045+h), max(.0004, H/2+.003+s*q*H/2*(1.045+h))) for x, h in ((.1085, .035), (.1085, .062), (.1195, .062), (.1195, .035))])
        grid_surface(P, p.blue_, cu=True, smooth=30)
def push_(g, d, to):
    """the same for a group that stands in a turned one: d is a direction of the world"""
    V, T = tree(parts(g)); W, U = tree(parts(to)); best = 9
    for v in V: h = U.ray_cast(v-d, d); best = min(best, h[3] if h[0] else 9)
    for v in W: h = T.ray_cast(v, -d); best = min(best, 1+h[3] if h[0] else 9)
    g.location += toys._par_().to_3x3().inverted()@(d*(best-1))
def f_milk(p):
    with G((-.078, .020, 0)):
        lathe([(0, .004), (.080, .004), (.086, 0), (.094, .005), (.097, .014), (.097, .026)], p.glas, n=36, smooth=60)
        lathe([(.097, .026), (.0975, .120), (.096, .195), (.088, .228), (.072, .258), (.060, .282), (.0565, .300)], p.milk, n=36, smooth=180); lathe([(.0565, .300), (.0565, .334), (.063, .340), (.063, .352), (.050, .354), (0, .354)], p.glas, n=36, smooth=60)
        n = 36; Z = [(0, .398), (.024, .397), (.042, .391), (.057, .380), (.066, .366), (.0665, .352), (.0625, .341), (.070, .331), (.082, .322), (.091, .316)]; P = []                      # cloth
        for i in range(n):
            a = 6.2832*i/n; P.append([(r*(1+w)*math.cos(a), r*(1+w)*math.sin(a), z+w*.05) for k, (r, z) in enumerate(Z) for w in ((.0, .0, .02, .03, .03, .02, .02, .07, .10, .12)[k]*math.sin(9*a+.5),)])
        o = grid_surface(P, p.clothw, cu=True, smooth=180); o.data.materials.append(p.clothp); o.data.materials.append(p.clothr); M_ = len(Z)-1
        for i in range(n):
            for j in range(M_): o.data.polygons[i*M_+j].material_index = (i//3 % 2)+((j+1)//2 % 2)
        torus(.0635, .0048, p.clothr, (0, 0, .341), n=30, m=6)
    with G((.108, -.050, 0)): milk(p, .195, .072, 30)
def f_flour(p):
    n = 44; k = 5.0; rg = random.Random(3)
    def sec(z, a_, b_, w=.0045):
        r = []
        for i in range(n):
            a = 6.2832*(i+.5)/n; c, s = math.cos(a), math.sin(a); q = (abs(c)**k+abs(s)**k)**(-1/k); v = Vector((c*q*a_, s*q*b_, z)); e = mn.noise(Vector((v.x*13, v.y*13, z*16)))*w*(.35 if s < -.6 else 1); side = -.010*max(0, 1-abs(v.y)/(b_*.45))*(abs(c) > .8)*min(1, z/.05); r.append(v+Vector((c*(e+side), s*e, 0)))
        return r
    A, B = .137, .098
    with G() as bag: grid_surface([[(0, 0, .003)]*n, sec(.0, A*.90, B*.88, 0), sec(.007, A*.96, B*.95, 0)]+[sec(z, A*x, B*x) for z, x in ((.030, 1.0), (.065, 1.03), (.10, 1.035), (.14, 1.03), (.175, 1.01), (.205, .99), (.232, .98), (.252, .98))], p.kraft, cv=True)
    r = sec(.254, A*1.0, B*1.0, .003)[::2]; o = tube(r+[r[0], r[1]], .0155, p.kraft2, 8, rad=lambda t: 1+.10*math.sin(t*37)+.07*math.sin(t*61), caps=False)                                   # rolled edge
    g = mound(p, p.flour, A*.98, B*.96, .250, .082, 32, 4.0, .05, 5, 1.15); label(bag, .098, .034, .236, p.wrap); word('FLOUR', .058, .192, bag, p.ink, .008)
    tr = tree(parts(bag))[1]; o = toys._par_().translation; y = lambda x, z: face(tr, x, z, o)-.0015                                       # ear of wheat
    q = curve([(-.050, 0, .022), (-.028, 0, .050), (.000, 0, .082), (.050, 0, .125)], 11); q = [Vector((v.x, y(v.x, v.z), v.z)) for v in q]; tube(q, .0036, p.wheat, 6)
    for i in range(6):
        c, t = at(q, .42+.096*i)
        for s in (-1, 1): d = Vector((t.x, 0, t.z)).normalized(); nn = Vector((-d.z, 0, d.x))*s; e = c+nn*.0125+d*.006; an = math.degrees(math.atan2((d+nn*.55).x, (d+nn*.55).z)); ball(.0145*(1-.05*i), p.wheat, (e.x, y(e.x, e.z), e.z), (.52, .34, 1.0), n=7, rot=(0, an, 0))
    c = q[-1]; ball(.0125, p.wheat, (c.x+.006, c.y, c.z+.005), (.5, .34, 1.1), n=9, rot=(0, 48, 0))
    for s, an in ((-1, -38), (1, 78)): z = .050; ball(.026, p.wheat, (-.028+(.010 if s > 0 else -.014), y(-.03, z), z+(.002 if s > 0 else .016)), (.22, .12, 1.0), n=9, rot=(0, an, 0))
    with G((-.012, -.038, .324), (38, -36, 6)) as sc:                                                                                                   # scoop
        P = []
        for i, (x, f) in enumerate(((-.075, .92), (-.050, 1.0), (-.015, 1.0), (.012, .92), (.024, .62), (.028, .05))): P.append([(x, .031*f*math.cos(t), .031*f*math.sin(t)*-1+.004) for t in np.linspace(-.15, math.pi+.15, 11)])
        o = grid_surface(P, p.honey, smooth=60); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .005; s.offset = 0
        with G((.022, 0, -.004), (0, 90, 0)): lathe([(0, 0), (.009, 0), (.0085, .020), (.0105, .050), (.0125, .078), (.0110, .092), (0, .096)], p.honey, n=12, smooth=60)
        ball(.030, p.flour, (-.030, 0, -.002), (1.45, .92, .55), n=12)

ITEMS = dict(tangerines=f_tangerines, lemons=f_lemons, pineapples=f_pineapples, tomatoes=f_tomatoes, sugar=f_sugar, butter=f_butter, milk=f_milk, flour=f_flour); ORG = {n: (k*2.5, 0, 0) for k, n in enumerate(ITEMS)}
def build(only=None, org=ORG):
    reset(); p = pal()
    for n, f in ITEMS.items():
        if only is None or n in only:
            with G(org[n]), using(isl=n):
                with G() as g: f(p)
                V = np.array(tree(parts(g))[0])-np.array(org[n]); c = (V.min(0)+V.max(0))/2; g.location = (-c[0], -c[1], -V[:, 2].min())
    return p
def round_(path):
    """numbers with fewer digits, so that the packed file is small: places to .4 mm"""
    C = dict(np.load(path)); q = lambda a, k: np.round(a/k)*k
    for n in ITEMS:
        v = C[n+'_co']; lo, hi = v.min(0), v.max(0); C[n+'_co'] = (lo+np.minimum(q((v-lo)/(hi-lo)*65535, 64), 65535)/65535*(hi-lo)).astype('f4')
        C[n+'_uv'] = q(C[n+'_uv'], 1/32).astype('f4'); C[n+'_no'] = (q(C[n+'_no']*127, 2 if n == 'tomatoes' else 4)/127).astype('f4'); C[n+'_ao'] = ((q(np.sqrt(np.clip(C[n+'_ao'], 0, 1))*255, 5)/255)**2).astype('f4')
    np.savez(path, **C)
def sizes():
    d, info = collect('V'); nm = np.array([x[1] for x in info])[d['obj']]
    for n in ITEMS:
        c = d['co'][nm == n]
        if len(c): c = c-np.array(ORG[n]); print(f'{n:11s}', len(c)//3, 'triangles, x %.3f..%.3f, y %.3f..%.3f, z %.3f..%.3f' % tuple(np.stack([c.min(0), c.max(0)], 1).ravel()), flush=True)
if __name__ == '__main__':
    if sys.argv[1] == 'make': build(); sizes(); toys.shade(sys.argv[2], ORG, {}); round_(sys.argv[2]); sys.exit()
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ITEMS); build(set(names)); sizes(); world('#c9d2e6', .75); W = M('#e6dccb', '#f7f0e2', 'clay', 1); box((60, .1, 8), W, (8, .41, 0)); box((60, 1, .1), M('#a87a4c', '#cda06c', 'wood', 1), (8, 0, -.05))
    for n in names:
        o = ORG[n]; a = area((o[0]-1.2, o[1]-2.6, 2.2), (o[0], o[1], .2), (.9, .9), 60, '#ffe6c6'); shot(f'{sys.argv[2]}_{n}.png', (o[0], o[1], .19), 0, 8, 1.25, samples=int(os.environ.get('SPP', 16)), res=(480, 440)); bpy.data.objects.remove(a)
