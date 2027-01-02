"""Grandma's kitchen: tiled wall, teal cabinets, a tall cabinet with the glowing oven, a window on the street, the big work table."""
import math
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *

R = np.random.default_rng
X0, X1, Y1, Y0, HH = KIT['x0'], KIT['x1'], KIT['y1'], KIT['y0'], KIT['h']
TOP, DEP = KIT['top'], KIT['depth']
KW = dict(cx=-1.16, w=.92, sill=1.10, top=2.06, t=.22)
OV = dict(cx=1.30, w=.70, d=.62, z0=.96, z1=1.50, h=2.22)          # tall cabinet with the oven at eye level
KT = dict(loc=(.02, -.42), w=1.86, d=.72, z=.76)                     # the work table in front


def body(): return M.paint('#5d8a86', .36, .07)
def white(): return M.paint('#f4ead9')
FR = np.eye(4); FR[:3, 0] = (1, 0, 0); FR[:3, 1] = (0, 0, 1); FR[:3, 2] = (0, -1, 0)       # picture plane that looks to the viewer


def knob(g, x, y, z, m): g.add(lathe([(.007, 0), (.006, .010), (.0135, .018), (.0155, .025), (.010, .031), (0, .032)], 20, smooth=20).tf(r=(math.pi / 2, 0, 0), loc=(x, y, z)), m)


def door(g, cx, z0, z1, w, yf, m, side=1, kn=None, panel=True):
    h = z1 - z0; cz = (z0 + z1) / 2; g.add(rbox(w - .012, .020, h - .012, .006, 3).tf(loc=(cx, yf - .006, cz)), m); mp = FR.copy(); mp[:3, 3] = (cx, yf - .0155, cz); pw, ph = w - .09, h - .09
    if panel and ph > .12: g.add(frame(pw, ph, [(0, 0), (.003, .006), (.010, .008), (.018, .003), (.022, .001), (.038, .001), (.052, .008), (.056, .009)]).mat(mp), m); g.add(plane(pw - .112, ph - .112).tf(loc=(0, 0, .009)).mat(mp), m)
    else: g.add(frame(w - .05, h - .05, [(0, 0), (.003, .004), (.008, .004), (.013, 0)]).mat(mp), m)
    if kn: knob(g, cx + side * (w / 2 - .035) if panel else cx, yf - .014, kn, M.metal(C['brass'], .25))


def shell(root):
    wall = M.plaster('#efd3b2'); wh = white(); ti = M.tiles(); kx0, kx1 = KW['cx'] - KW['w'] / 2, KW['cx'] + KW['w'] / 2; s, t = KW['sill'], KW['top']; g = Geo()
    def back(a, b, z0, z1, m): g.add(quad((a, Y1, z0), (b, Y1, z0), (b, Y1, z1), (a, Y1, z1), [(a, z0), (b, z0), (b, z1), (a, z1)]), m)
    back(X0, X1, 0, TOP, wh); back(X0, kx0, TOP, 1.44, ti); back(kx1, X1, TOP, 1.44, ti); back(kx0, kx1, TOP, s, ti); back(X0, kx0, 1.44, HH, wall); back(kx1, X1, 1.44, HH, wall); back(kx0, kx1, t, HH, wall)
    for x, sg in ((X0, 1), (X1, -1)):
        for a, b, m in ((0, .82, wh), (.82, HH, wall)):
            q = [(x, Y0, a), (x, Y1, a), (x, Y1, b), (x, Y0, b)]; uv = [(y * -sg, z) for _, y, z in q]; g.add(quad(*(q if sg > 0 else q[::-1]), uv=uv if sg > 0 else uv[::-1]), m)
    g.obj('k_walls', root, ao=False); g = Geo(); g.add(quad((X0, Y0, 0), (X1, Y0, 0), (X1, Y1, 0), (X0, Y1, 0)), M.parquet()); g.add(quad((X0, Y1, HH), (X1, Y1, HH), (X1, Y0, HH), (X0, Y0, HH)), M.plaster()); g.obj('k_floor', root, ao=False)
    g = Geo(); corn = [(0, -.10), (.012, -.098), (.022, -.076), (.050, -.046), (.085, -.020), (.090, 0)]; rail = [(0, -.012), (.010, -.010), (.014, 0), (.010, .010), (0, .012)]
    g.add(strip((X0, Y1, HH), (X1, Y1, HH), corn, (0, -1, 0)), wh); g.add(strip((X0, Y0, HH), (X0, Y1, HH), corn, (1, 0, 0)), wh); g.add(strip((X1, Y1, HH), (X1, Y0, HH), corn, (-1, 0, 0)), wh)
    for a, b in ((X0, kx0 - .07), (kx1 + .07, X1)): g.add(strip((a, Y1, 1.452), (b, Y1, 1.452), rail, (0, -1, 0)), M.ceramic('#3f7f83'))
    # window: reveal, boards round it, two sashes, sill
    yo = Y1 + KW['t']; w = KW['w']; H = t - s; cz = (s + t) / 2; cx = KW['cx']
    g.add(quad((kx0, Y1, s), (kx0, yo, s), (kx0, yo, t), (kx0, Y1, t)), wh); g.add(quad((kx1, yo, s), (kx1, Y1, s), (kx1, Y1, t), (kx1, yo, t)), wh); g.add(quad((kx0, Y1, t), (kx0, yo, t), (kx1, yo, t), (kx1, Y1, t)), wh)
    for x in (kx0 - .032, kx1 + .032): g.add(rbox(.066, .024, H + .10, .006, 3).tf(loc=(x, Y1 - .010, cz + .05)), wh)
    g.add(rbox(w + .17, .034, .080, .007, 3).tf(loc=(cx, Y1 - .014, t + .060)), wh); g.add(rbox(w + .22, .14 + KW['t'], .034, .014, 4).tf(loc=(cx, Y1 + KW['t'] / 2 - .07, s - .016)), wh); yf = yo - .05
    for sg in (-1, 1):
        c = cx + sg * w / 4; hw = w / 2
        for x in (c - hw / 2 + .032, c + hw / 2 - .032): g.add(rbox(.060, .055, H - .004, .010, 3).tf(loc=(x, yf, cz)), wh)
        for z in (s + .034, t - .034, s + H * .66): g.add(rbox(hw - .01, .052, .064 if z != s + H * .66 else .030, .010, 3).tf(loc=(c, yf, z)), wh)
    g.obj('k_trim', root, ao=False); g = Geo(); g.add(quad((kx0, yf, s), (kx1, yf, s), (kx1, yf, t), (kx0, yf, t)), M.glass()); gl = g.obj('k_glass', root, ao=False); gl.visible_shadow = False


def curtain(root):
    """two short curtains on a brass rod"""
    cx, w = KW['cx'], KW['w']; y = Y1 - .075; zr = 2.17; br = M.metal(C['brass'], .3); g = Geo(); g.add(sweep([(cx - w / 2 - .15, y, zr), (cx + w / 2 + .15, y, zr)], .0095, 12), br); mt = M.print_cloth('curtain', .36, .45, .35, .16)
    for sg in (-1, 1):
        u = np.linspace(0, 1, 120); v = np.linspace(0, 1, 50); U, V = np.meshgrid(u, v, indexing='ij'); k = np.clip(1 - V, 0, 1); wid = .30 - .07 * np.sin(np.clip(V * 1.2, 0, 1) * math.pi) ** 2; out = cx + sg * (w / 2 + .12); X = out - sg * wid * U; Z = zr - .02 - V * (zr - 1.20)
        Y = y + .020 * np.sin(U * TAU * 5.5 + .5 * np.sin(V * 4)) * (.5 + .5 * V) + .004 * np.sin(V * 9 + U * 5); g.add(sheet(np.stack([X, Y, Z], -1)[:: (-1 if sg < 0 else 1)], .003, uv=np.stack([U * 1.1, 1 - V * 1.5], -1)[:: (-1 if sg < 0 else 1)]), mt)
        for i in range(6): a = np.linspace(0, TAU, 18, endpoint=False); xx = out - sg * .30 * (i + .5) / 6; g.add(sweep(np.stack([np.full(18, xx), y + np.cos(a) * .015, zr - .005 + np.sin(a) * .015], -1), .0022, 6, closed=True), br)
    g.obj('k_curtains', root)


def cabinets(root):
    m = body(); g = Geo(); x0, x1 = X0 + .005, OV['cx'] - OV['w'] / 2 - .005; yf = Y1 - DEP; n = 5; w = (x1 - x0) / n; cx = (x0 + x1) / 2
    g.add(rbox(x1 - x0, DEP - .06, .09, .005).tf(loc=(cx, Y1 - DEP / 2 + .03, .045)), m); g.add(rbox(x1 - x0, DEP, TOP - .13, .006).tf(loc=(cx, Y1 - DEP / 2, .09 + (TOP - .13) / 2)), m)
    for i in range(n): c = x0 + w * (i + .5); door(g, c, .10, .62, w, yf, m, 1 if i % 2 == 0 else -1, .54); door(g, c, .635, .805, w, yf, m, 0, .72, False)
    g.add(rbox(x1 - x0 + .01, DEP + .03, .038, .012, 4).tf(loc=(cx, Y1 - DEP / 2 - .012, TOP - .019)), M.wood('#8d5a30', '#cf9a5e', 1.3)); g.obj('k_cabinets', root)
    # two open shelves between the window and the oven
    g = Geo(); wd = M.wood('#8d5a30', '#cf9a5e', 1.3); br = M.metal(C['brass'], .28); a, b = -.50, OV['cx'] - OV['w'] / 2 - .05; zs = (1.50, 1.86)
    for z in zs:
        g.add(rbox(b - a, .20, .026, .008, 3).tf(loc=((a + b) / 2, Y1 - .10, z)), wd)
        for x in (a + .12, b - .12): g.add(sweep(spline([(x, Y1 - .004, z - .14), (x, Y1 - .05, z - .10), (x, Y1 - .15, z - .03), (x, Y1 - .165, z - .014)], 16), .006, 8), br); g.add(sweep([(x, Y1 - .004, z - .15), (x, Y1 - .004, z - .012), (x, Y1 - .165, z - .014)], .0055, 8), br)
    for x in np.linspace(a + .06, b - .06, 6): g.add(sweep(spline([(x, Y1 - .175, zs[0] - .010), (x, Y1 - .178, zs[0] - .032), (x, Y1 - .165, zs[0] - .044), (x, Y1 - .155, zs[0] - .034)], 14), .0025, 7), br)
    g.obj('k_shelves', root); return zs, (a, b)


def jar(g, x, y, z, r, h, fill, lid='#c98f55'):
    """painted tin with a wooden lid and a cream band"""
    g.add(lathe([(0, 0), (r * .96, 0), (r, .006), (r, h - .006), (r * .96, h), (0, h)], 40, smooth=30).tf(loc=(x, y, z)), M.enamel(fill, .28)); g.add(lathe([(r * 1.006, h * .34), (r * 1.014, h * .36), (r * 1.014, h * .66), (r * 1.006, h * .68)], 40, smooth=30).tf(loc=(x, y, z)), M.ceramic('#fff1d8'))
    g.add(lathe([(0, h - .002), (r * .99, h - .002), (r * 1.03, h + .004), (r * 1.03, h + .018), (r * .9, h + .024), (.016, h + .025), (.010, h + .032), (.015, h + .044), (.008, h + .052), (0, h + .052)], 30, smooth=24).tf(loc=(x, y, z)), M.wood('#8d5a30', lid, 2))


def things(root, zs, ab):
    g = Geo(); a, b = ab; y = Y1 - .105; z = zs[0] + .013; cols = ('#b4506a', '#d99a3d', '#3f7f83', '#c8703a')
    for i, c in enumerate(cols): jar(g, a + .10 + i * .135, y, z, .050, .15 + .02 * (i % 2), c)
    for i in range(4): P.cup(g, (a + .72 + i * .115, y, z), 2.2 + i * .25, rim=('rose', 'teal', 'honey', 'rose')[i], saucer=False, tea=False)
    z = zs[1] + .013
    for i, x in enumerate((.10, .31, .52)): 
        q = Geo(); P.plate(q, .098, 0, rim=('teal', 'rose', 'honey')[i])
        for p, mi in q.items: g.add(p.tf(r=(math.radians(79), 0, 0), loc=(a + x, Y1 - .035, z + .108)), q.mats[mi])
    P.teapot(g, (a + .82, y, z), math.radians(200), .82, '#b4506a'); jar(g, a + 1.02, y, z, .046, .15, '#d99a3d'); jar(g, a + 1.15, y, z, .046, .12, '#3f7f83'); g.obj('k_shelf_things', root)
    # copper pans on the hooks
    g = Geo(); cu = M.metal('#c77b4e', .22)
    for i, (x, r) in enumerate(((a + .30, .062), (a + .55, .074), (a + .78, .056))):
        pr = [(0, 0), (r * .92, 0), (r, .010), (r * 1.02, .050), (r * .97, .050), (r * .93, .012), (0, .006)]; zz = zs[0] - .055 - .13 - r; q = lathe(pr, 40, smooth=24); g.add(q.tf(r=(math.pi / 2, 0, 0), loc=(x, Y1 - .125, zz)), cu); g.add(sweep(spline([(x, Y1 - .150, zz + r * .95), (x, Y1 - .156, zz + r + .06), (x, Y1 - .158, zz + r + .13)], 12), [.0075] * 6 + [.006] * 6, 8), cu)
    g.obj('k_pans', root)
    g = Geo(); z = TOP                                             # worktop: kettle, wooden spoons, bread, board
    k = (.10, Y1 - .30, z); g.add(lathe([(0, .004), (.085, .004), (.092, 0), (.098, .006), (.104, .050), (.094, .105), (.060, .135), (.030, .140)], 48, smooth=40).tf(loc=k), M.enamel('#b4506a')); g.add(lathe([(.034, .137), (.035, .143), (.022, .152), (.008, .156), (.007, .162), (.013, .170), (.010, .180), (0, .182)], 30, smooth=24).tf(loc=k), M.enamel('#b4506a')); g.add(sweep(spline([(.085, 0, .070), (.125, 0, .090), (.150, 0, .125)], 14), np.linspace(.019, .009, 14), 12).tf(r=(0, 0, math.radians(205)), loc=k), M.enamel('#b4506a')); g.add(sweep(spline([(-.075, 0, .120), (-.080, 0, .190), (0, 0, .228), (.080, 0, .190), (.075, 0, .120)], 30), [.005] * 8 + [.009] * 14 + [.005] * 8, 10).tf(r=(0, 0, math.radians(25)), loc=k), M.wood('#6b3d22', '#a8693a', 2))
    k = (-.42, Y1 - .22, z); g.add(lathe([(0, .004), (.050, .004), (.056, 0), (.060, .006), (.066, .07), (.058, .13), (.062, .145), (.056, .145), (.052, .12), (0, .10)], 40, smooth=40).tf(loc=k), M.ceramic('#3f7f83')); wd = M.wood('#9a6233', '#d6a468', 2.2); r = R(3)
    for i in range(5):
        an = i * 1.26; d = np.array([math.cos(an) * .05, math.sin(an) * .035, .20 + .03 * r.uniform(-1, 1)]); p0 = np.array(k) + [0, 0, .09]; g.add(sweep([p0, p0 + d * .6, p0 + d], [.0055, .005, .006], 8), wd); q = lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0, math.pi, 14)], 18); g.add(q.tf(sc=(.021, .008, .030), r=(0, 0, an), loc=p0 + d * 1.1), wd)
    P.plant('k_herb', 'geranium', root, (KW['cx'] + .20, Y1 + .02, KW['sill']), .72, 9, 'orange'); P.plant('k_herb2', 'ivy', root, (KW['cx'] - .24, Y1 + .02, KW['sill']), .6, 6, 'honey'); g.obj('k_worktop_things', root)


def oven(root):
    m = body(); cx, w, d, h = OV['cx'], OV['w'], OV['d'], OV['h']; g = Geo(); yf = Y1 - d; z0, z1 = OV['z0'], OV['z1']; br = M.metal(C['brass'], .25); en = M.enamel('#efe0c6', .2)
    for x in (cx - w / 2 + .018, cx + w / 2 - .018): g.add(rbox(.036, d, h - .07, .006, 3).tf(loc=(x, Y1 - d / 2, .07 + (h - .07) / 2)), m)
    g.add(rbox(w - .04, d - .05, .07, .004).tf(loc=(cx, Y1 - d / 2 + .03, .035)), m); g.add(rbox(w - .07, d, z0 - .09, .004).tf(loc=(cx, Y1 - d / 2, .07 + (z0 - .09) / 2)), m); g.add(rbox(w - .07, d, h - z1 - .02, .004).tf(loc=(cx, Y1 - d / 2, z1 + .02 + (h - z1 - .02) / 2)), m)
    door(g, cx, .09, .60, w - .03, yf, m, -1, .53); door(g, cx, .615, z0 - .03, w - .03, yf, m, 0, .775, False)
    for sg in (-1, 1): door(g, cx + sg * (w - .03) / 4, z1 + .04, h - .03, (w - .03) / 2, yf, m, -sg, z1 + .12)
    g.add(rbox(w + .06, d + .05, .050, .014, 4).tf(loc=(cx, Y1 - d / 2 - .012, h + .010)), m); g.obj('k_oven_cabinet', root)
    # the oven itself: enamel front with a window, towel rail and knobs; the inside glows
    g = Geo(); W = w - .075; ow, oh = W - .15, .235; oz = z0 + .175; y = yf - .012
    for a, b, c, e in ((cx - W / 2, cx - ow / 2, z0, z1), (cx + ow / 2, cx + W / 2, z0, z1), (cx - ow / 2, cx + ow / 2, z0, oz - oh / 2), (cx - ow / 2, cx + ow / 2, oz + oh / 2, z1)): g.add(rbox(b - a + .001, .030, e - c, .004, 2).tf(loc=((a + b) / 2, y, (c + e) / 2)), en)
    mp = FR.copy(); mp[:3, 3] = (cx, y - .015, oz); g.add(frame(ow + .030, oh + .030, [(0, 0), (.003, .008), (.012, .010), (.018, .004), (.020, -.020)]).mat(mp), br)
    g.add(sweep(spline([(cx - ow / 2, y - .015, oz + oh / 2 + .048), (cx - ow / 2, y - .055, oz + oh / 2 + .048), (cx - ow / 2 + .03, y - .060, oz + oh / 2 + .048), (cx + ow / 2 - .03, y - .060, oz + oh / 2 + .048), (cx + ow / 2, y - .055, oz + oh / 2 + .048), (cx + ow / 2, y - .015, oz + oh / 2 + .048)], 40), .0085, 10), br)
    for i in range(4): x = cx + (i - 1.5) * .125; kz = z1 - .062; g.add(lathe([(.024, 0), (.024, .006), (.017, .008), (.016, .026), (.012, .029), (0, .029)], 30, smooth=24).tf(r=(math.pi / 2, 0, 0), loc=(x, y - .015, kz)), br); g.add(rbox(.004, .004, .016, .001, 1).tf(loc=(x, y - .045, kz + .003)), M.enamel('#8d3a55'))
    g.obj('k_oven_front', root); g = Geo(); dk = M.enamel('#5a3a2c', .5); D = .42; a, b, c, e = cx - ow / 2, cx + ow / 2, oz - oh / 2, oz + oh / 2; yy = y; yb = y + D
    g.add(quad((a, yb, c), (b, yb, c), (b, yb, e), (a, yb, e)), dk); g.add(quad((a, yy, c), (b, yy, c), (b, yb, c), (a, yb, c)), dk); g.add(quad((a, yb, e), (b, yb, e), (b, yy, e), (a, yy, e)), dk); g.add(quad((a, yy, c), (a, yb, c), (a, yb, e), (a, yy, e)), dk); g.add(quad((b, yb, c), (b, yy, c), (b, yy, e), (b, yb, e)), dk)
    for x in np.linspace(a + .02, b - .02, 13): g.add(sweep([(x, yy + .05, oz - .055), (x, yb - .02, oz - .055)], .0028, 6), M.metal('#8d8378', .3))
    g.add(sweep([(a + .01, yy + .05, oz - .055), (b - .01, yy + .05, oz - .055)], .0045, 8), M.metal('#8d8378', .3))
    g.add(sweep(np.stack([cx + np.sin(np.linspace(0, TAU * 2.5, 60)) * 0 + np.linspace(-ow / 2 + .04, ow / 2 - .04, 60), yy + .22 + .10 * np.sin(np.linspace(0, TAU * 3, 60)), np.full(60, oz + oh / 2 - .018)], -1), .006, 8), M.glow('#ff9a4a', 9)); g.obj('k_oven_inside', root, ao=False)
    g = Geo(); g.add(quad((a, yy - .004, c), (b, yy - .004, c), (b, yy - .004, e), (a, yy - .004, e)), M.glass()); gl = g.obj('k_oven_glass', root, ao=False); gl.visible_shadow = False
    return dict(oven=(cx, y - .03, oz), oven_size=(ow, oh), buns=(cx, yy + .20, oz - .050))


def buns(root, at):
    """a tray of buns baking in the oven"""
    g = Geo(); import food; g.add(rbox(.34, .22, .010, .004, 2).tf(loc=at), M.metal('#6d5a4c', .4)); r = R(2)
    for i in range(3):
        for k in range(2): q = lathe([(0, 0), (.040, 0), (.050, .012), (.046, .032), (.028, .046), (0, .050)], 26, smooth=24); g.add(q.tf(r=(0, 0, r.uniform(0, 6)), loc=(at[0] + (i - 1) * .105, at[1] + (k - .5) * .10, at[2] + .006)), M.paint('#d08a3e', .35))
    g.obj('k_buns', root, ao=False)


def table(root):
    """long wooden work table with what Grandma has used; its middle right stays free for the special dish"""
    (x, y), w, d, z = KT['loc'], KT['w'], KT['d'], KT['z']; o = empty('k_table', (x, y, 0), parent=root); g = Geo(); wd = M.wood('#8a542b', '#d09a5f', 1.1, .45); n = 5; r = R(6)
    for i in range(n): g.add(rbox(w, d / n - .003, .046, .007, 3, (8, 1, 1)).tf(loc=(r.uniform(-.004, .004), -d / 2 + d / n * (i + .5), z - .023)), wd)
    lg = M.paint('#f0e2cb', .4); g.add(rbox(w - .16, d - .14, .10, .006).tf(loc=(0, 0, z - .096)), lg)
    for sx in (-1, 1):
        for sy in (-1, 1): g.add(lathe([(0, 0), (.026, 0), (.030, .012), (.024, .04), (.032, .16), (.040, .34), (.034, .46), (.026, .48), (.040, .50), (.040, .70), (0, .70)], 28, smooth=50).tf(loc=(sx * (w / 2 - .10), sy * (d / 2 - .09), 0)), lg)
    g.obj('k_table_body', o); g = Geo(); Z = z + .0005
    # flour board, rolling pin, bowl of cherries, eggs, flour, jug of milk
    bx, by = -.60, -.08; g.add(rbox(.46, .32, .020, .008, 3).tf(r=(0, 0, .12), loc=(bx, by, Z + .010)), M.wood('#9a6a3c', '#e0b57c', 1.6)); a = np.linspace(0, TAU, 60, endpoint=False); rr = .12 * (1 + .16 * np.sin(a * 3 + 1) + .08 * np.sin(a * 7)); g.add(prism(np.stack([np.cos(a) * rr * 1.25, np.sin(a) * rr], -1), .0016, .0006, 1).tf(loc=(bx, by, Z + .0200)), M.paint('#fbf3e4', .9, 0))
    L = .20; rp = lathe([(0, -L - .09), (.010, -L - .088), (.014, -L - .05), (.009, -L - .010), (.010, -L), (.026, -L), (.028, -L + .01), (.028, L - .01), (.026, L), (.010, L), (.009, L + .010), (.014, L + .05), (.010, L + .088), (0, L + .09)], 28, smooth=50); g.add(rp.tf(r=(0, math.pi / 2, 0)).tf(r=(0, 0, .55), loc=(bx + .03, by - .03, Z + .049)), M.wood('#9a6233', '#dcae74', 2))
    k = (-.20, .17, Z); g.add(lathe([(0, .006), (.050, .006), (.056, 0), (.060, .006), (.088, .040), (.104, .082), (.100, .083), (.083, .044), (.050, .016), (0, .013)], 48, smooth=40).tf(loc=k), M.ceramic('#3f7f83')); import food; ch = food.berry('#6a0f2b', '#c4304a')
    for i in range(46): q = math.sqrt(r.uniform(0, 1)) * .078; t = r.uniform(0, TAU); b = lathe([(math.sin(u), -math.cos(u)) for u in np.linspace(0, math.pi, 10)], 14); g.add(b.tf(sc=.0115, loc=(k[0] + q * math.cos(t), k[1] + q * math.sin(t), k[2] + .075 + .022 * (1 - (q / .08) ** 2) + r.uniform(-.004, .004))), ch)
    for i, (ex, ey, er) in enumerate(((-.86, .18, .3), (-.79, .22, 1.9), (-.80, .13, 4.0))): e = lathe([(math.sin(u) * .0215 * (1 - .10 * math.cos(u) * -1), -math.cos(u) * .028) for u in np.linspace(0, math.pi, 22)], 24, smooth=22); g.add(e.tf(r=(math.pi / 2 - .1, 0, er), loc=(ex, ey, Z + .0215)), M.ceramic('#e9c8a2', rough=.4))
    k = (-.52, .24, Z); g.add(lathe([(0, .004), (.046, .004), (.052, 0), (.058, .010), (.060, .07), (.042, .125), (.050, .150), (.046, .150), (.038, .125), (.050, .06), (0, .02)], 40, smooth=40).tf(loc=k), M.ceramic('#fff6ea')); g.add(P.ring_part(.0605, .060, .004).tf(loc=k), M.ceramic('honey')); hd = spline([(.044, 0, .125), (.082, 0, .125), (.092, 0, .085), (.060, 0, .045)], 20); g.add(sweep(hd, .006, 9).tf(loc=k), M.ceramic('#fff6ea')); g.add(lathe([(0, .11), (.041, .112)], 26).tf(loc=k), M.ceramic('#fffaf0'))
    P.napkin(g, (.40, -.02, 0.0), .05, 'rose', .20) if 0 else None
    g.obj('k_table_things', o, (0, 0, 0)); return o


def lamp(root):
    """enamel dome above the table"""
    o = empty('k_lamp', (-.10, -.20, 0), parent=root); z = 2.03; g = Geo(); g.add(lathe(spline([(.205, 0), (.200, .010), (.168, .070), (.090, .120), (.038, .140), (.030, .170), (.016, .185)], 30), 60, smooth=40).tf(loc=(0, 0, z)), M.enamel('#3f7f83', .2)); g.add(lathe(spline([(.016, .180), (.036, .136), (.086, .115), (.162, .066), (.196, .008), (.205, 0)], 30), 60, smooth=40).tf(loc=(0, 0, z - .001)), M.enamel('#fbf1dd', .3)); g.add(sweep([(0, 0, z + .18), (0, 0, HH)], .004, 8), M.cloth('#7a4526')); s = g.obj('k_lamp_dome', o)
    g = Geo(); q = lathe([(math.sin(t) * .036, -math.cos(t) * .036) for t in np.linspace(0, math.pi, 20)], 24, smooth=20); g.add(q.tf(loc=(0, 0, z + .055)), M.shade('#ffd9a0', '#ffe6bd', 1.0)); b = g.obj('k_lamp_bulb', o, ao=False); b.visible_shadow = False; return o


def build(root):
    parts = {}; shell(root); curtain(root); zs, ab = cabinets(root); things(root, zs, ab); a = oven(root); parts['buns'] = empty('k_buns_root', parent=root); buns(parts['buns'], a['buns']); parts['table'] = table(root); parts['lamp'] = lamp(root); return parts, a
