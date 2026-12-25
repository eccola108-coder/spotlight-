"""Things that several places of the town share: houses, street lamps, firs, a decorated tree, a fire basket, strings of lights, a fence."""
from kit import *

BULBS = []                                                     # (x, y, z, colour 0..4 | 6 lamp glow | 9 candle, size)
GLOW = ['#ffb35c', '#ff6f5e', '#ffe2a0', '#7fd6a0', '#ffa24a']
Z = Vector((0, 0, 1))
class P_: pass
def palette():
    p = P_(); p.snow = M('#dfe7f1', '#ffffff', 'clay', .6, sheen=.5); p.snow2 = M('#d3dfee', '#f8fbff', 'clay', .35, sheen=.5)
    p.oak = M('#7d4f30', '#b07a4c', 'wood', .7, gloss=.25); p.dark = M('#5b3a28', '#86593b', 'wood', .8, gloss=.2); p.pale = M('#d8b98e', '#f1dcba', 'wood', .7, gloss=.2); p.honey = M('#a9713f', '#d79e62', 'wood', .55, gloss=.3); p.cream = M('#e2d3b8', '#f6ecd9', 'clay', .5, gloss=.12)
    p.pine = [M('#1d4a38', '#3f7a5b', 'felt', 2.2, sheen=.5), M('#235541', '#4b8a67', 'felt', 2.2, sheen=.5), M('#1a4334', '#376e52', 'felt', 2.2, sheen=.5)]
    p.gold = M('#b98a3c', '#e9c274', 'clay', 1, gloss=.8); p.iron = M('#2b3a3a', '#46595a', 'clay', 1, gloss=.4); p.berry = M('#8f2733', '#c0454f', 'felt', 1.5, sheen=.7); p.berryw = M('#8e2a34', '#b9444c', 'wood', .8, gloss=.2); p.mand = M('#cf6d2a', '#f0a052', 'felt', 1.5, sheen=.5); p.white = M('#e9dfce', '#fffaf0', 'felt', 2, sheen=.4); p.greenw = M('#2a5b46', '#4b8769', 'wood', .8, gloss=.2)
    p.balls = [M('#a3222f', '#c8404a', 'clay', 1, gloss=.85), M('#e6dccb', '#fff8ea', 'clay', 1, gloss=.75), p.gold, M('#dc7a2e', '#f3a358', 'clay', 1, gloss=.8)]; p.win = M('#ffb65a', '#ffd58c', 'clay', 1, emit=3.2, col='#ffb65e'); p.ice = M('#bcd3ea', '#f2f8ff', 'clay', 2, gloss=.8); return p

def where(x, y, z=0.0):
    """a point of the current group in the world: lights are listed there"""
    return (_par_()@Vector((x, y, z)))
def _par_():
    from kit import _par
    bpy.context.view_layer.update(); return _par[-1].matrix_world.copy() if _par[-1] else Matrix()
def glow(x, y, z, c, s): p = where(x, y, z); BULBS.append((p.x, p.y, p.z, c, s))
def string(pts, n, size=.045, phase=0, cord=None, drop=.05):
    """a cord with little lamps that hang from it"""
    if cord: tube(pts, .011, cord, 5)
    m = _par_()
    for i in range(n): p, _ = at(pts, (i+.5)/n); p = m@(p-Z*drop); BULBS.append((p.x, p.y, p.z, (i+phase) % 5, size))
def rough(o, k=.2, f=3.0, seed=0):
    for v in o.data.vertices: v.co *= 1+k*mn.noise(v.co*f+Vector((seed*3.1, seed, 0)))
    return o

def house(p, w, d, h, wall, roof, k=0, door=True, lights=True):
    """the front looks to -y; stands on z = 0"""
    wl = M(wall, mix(wall, '#ffffff', .18), 'wood', .8); rf = M(roof, mix(roof, '#ffffff', .15), 'wood', 1); gh = w*.52; n = max(4, round(h/.36)); s = h/n
    for i in range(n):                                                                                         # walls of planks
        for sy in (-1, 1): box((w, .1, s*.97), wl, (0, sy*(d/2-.05), (i+.5)*s), bevel=.022, seg=1)
        for sx in (-1, 1): box((.1, d, s*.97), wl, (sx*(w/2-.05), 0, (i+.5)*s), bevel=.022, seg=1)
    for sy in (-1, 1): prism([(-w/2, 0), (w/2, 0), (0, gh)], .1, wl, (0, sy*(d/2-.05)-.05, h), bevel=.02)
    for sx in (-1, 1):
        for sy in (-1, 1): box((.16, .16, h+.02), p.cream, (sx*(w/2-.03), sy*(d/2-.03), h/2), bevel=.03, grain=2)
    for sg in (-1, 1):
        a = math.degrees(math.atan2(gh, w/2)); L = math.hypot(w/2, gh)+.34
        with G((sg*(w/4+.06), 0, h+gh/2-.05), (0, sg*a, 0)): box((L, d+.44, .1), rf, (0, 0, .05), bevel=.03); soft((L*1.02, d+.58, .34), p.snow, (0, 0, .19), k=3.4, puff=.12, n=7, wr=.05, seed=k+sg)
        e = Vector((sg*(w/2+.28), 0, h-.30))
        for i in range(int(d*3)): q = R.uniform(.08, .24); lathe([(0, -q), (.012, -q*.6), (.026, 0), (0, .02)], p.ice, (e.x, -d/2-.15+(i+.5)*d/int(d*3), e.z+.18), n=6)
    if lights:
        for sg in (-1, 1): string([(sg*(w/2+.24), -d/2-.26, h-.18), (0, -d/2-.26, h+gh+.06)], 7, .05, k)
    def window(x, z, a=.46, b=.56):
        box((a, .06, b), p.win, (x, -d/2-.01, z), bevel=.01, seg=1)
        for q, r_, ox, oz in ((a+.12, .07, 0, b/2+.03), (a+.16, .08, 0, -b/2-.03), (.07, b+.08, -a/2-.03, 0), (.07, b+.08, a/2+.03, 0), (.035, b, 0, 0), (a, .035, 0, .03)): box((q, .1, r_), p.cream, (x+ox, -d/2-.03, z+oz), bevel=.012, seg=1)
        snowcap((x-a/2-.05, -d/2-.08, z-b/2+.01), (x+a/2+.05, -d/2-.08, z-b/2+.01), .12, .09, p.snow, over=.02, n=6, m=6)
    two = h > 2.3
    for sx in (-1, 1):
        if two: window(sx*w*.25, h*.76)
        if not door or sx < 0: window(sx*w*.25, h*.33)
    if door:
        x = w*.22; box((.62, .1, 1.16), p.cream, (x, -d/2-.02, .58), bevel=.03); box((.48, .1, 1.04), M('#7a3a2c', '#a35a42', 'wood', 1), (x, -d/2-.05, .54), bevel=.03, grain=2); ball(.03, p.gold, (x+.17, -d/2-.12, .55), n=8); torus(.13, .042, p.pine[1], (x, -d/2-.12, .80), (90, 0, 0), 18, 7, wob=.25); box((.95, .5, .08), p.oak, (x, -d/2-.24, 1.30), (14, 0, 0), bevel=.02); snowcap((x-.5, -d/2-.24, 1.33), (x+.5, -d/2-.24, 1.33), .5, .14, p.snow, n=8, m=8); box((.8, .4, .1), p.pale, (x, -d/2-.2, .05), bevel=.03)
    window(0, h+gh*.36, .34, .38); box((.34, .42, 1.0), M('#a8604a', '#cc8468', 'clay', 1.6), (w*.27, d*.12, h+gh*.86), bevel=.03); snowcap((w*.27-.17, d*.12, h+gh*.86+.5), (w*.27+.17, d*.12, h+gh*.86+.5), .46, .16, p.snow, over=.04, n=6)
    snowcap((-w/2-.3, -d/2-.02, 0), (w/2+.3, -d/2-.02, 0), .5, .16, p.snow2, seed=k, n=14); glow(0, -d/2-.3, h*.45, 6, .9)

def street_lamp(p, h=2.45, wreath=True, k=0):
    lathe([(0, 0), (.15, 0), (.15, .07), (.10, .12), (.075, .30), (.045, .36), (.038, h-.1), (.085, h-.05), (.10, h), (0, h)], p.iron, n=14); torus(.06, .018, p.iron, (0, 0, h*.62), n=16, m=6)
    lathe([(.085, h), (.165, h+.37), (0, h+.37)], M('#ffd18a', '#ffe6b8', 'clay', 1, emit=5, col='#ffc067'), n=6)
    for i in range(6): a = 6.2832*i/6; tube([(.088*math.cos(a), .088*math.sin(a), h), (.17*math.cos(a), .17*math.sin(a), h+.37)], .011, p.iron, 5)
    lathe([(0, h+.60), (.05, h+.52), (.13, h+.44), (.23, h+.37), (0, h+.35)], p.iron, n=6); lathe([(0, h+.68), (.07, h+.65), (.16, h+.53), (.235, h+.42), (.20, h+.40), (0, h+.42)], p.snow, n=12, smooth=180, wob=lambda a, z: 1+.10*math.sin(3*a+k)); snowcap((-.13, -.02, 0), (.15, .03, 0), .34, .12, p.snow, seed=k, n=8)
    if wreath:
        with G((0, -.07, h*.80)):
            for i in range(26):
                a = 6.2832*i/26; c = Vector((.15*math.cos(a), 0, .15*math.sin(a))); lv = Leaves(); lv.add(c, (math.cos(a+1.2*(1 if i % 2 else -1)), -.35, math.sin(a+1.2*(1 if i % 2 else -1))), (0, -1, 0), .11, .03, .012, .1, 3, 5); lv.done(p.pine[i % 3])
            bow(p.berry, (0, -.05, -.15), .62); [ball(.022, p.balls[0], (.15*math.cos(a), -.05, .15*math.sin(a)), n=8) for a in (.6, 2.2, 3.6)]
    glow(0, 0, h+.16, 6, .75)

def fir_shape(p, H=2.6, Rb=1.0, tiers=9, dense=1.0, snow=True, w0=.2, seed=0, z0=.5):
    """a snowy fir; returns its main branches: (tip, outward direction, tier 0..1)"""
    cyl(.11, .5, p.dark, (0, 0, -.1), r2=.08, n=8); A = [Leaves() for _ in p.pine]; sn = Leaves(); tips = []
    for k in range(tiers):
        u = k/(tiers-1); r = Rb*(1-u)**.86+.17*Rb; z = z0+(H-z0-.28)*u; n = int((7*(1-u)+5)*dense); dr = .52-.24*u
        for i in range(n):
            a = 6.2832*(i+.5*(k % 2)+R.uniform(-.1, .1))/n; d = Vector((math.cos(a), math.sin(a), .1+.7*u)); L = r*R.uniform(.92, 1.06); c = Vector((0, 0, z)); w_ = w0+.5*w0*(1-u); A[(i+k) % 3].add(c, d, (0, 0, 1), L, w_, .05, dr, 4, 6, .7); dn = d.normalized(); tips.append((c+dn*L-Z*dr*L, Vector((math.cos(a), math.sin(a), 0)), u))
            if snow: sn.add(c+Vector((0, 0, .055)), d, (0, 0, 1), L*R.uniform(.72, .9), w_*.86, .05, dr, 3, 6, .7)
    [a.done(m) for a, m in zip(A, p.pine)]
    if snow: sn.done(p.snow); lathe([(.12, H-.3), (.08, H-.1), (0, H+.02)], p.snow, n=8, smooth=180)
    return tips

def party_tree(p, H=2.9, Rb=1.15, k=0):
    """the big New Year tree outside: snow, glass balls, lights, a star"""
    tips = fir_shape(p, H, Rb, 12, 1.45, True, .15, z0=.45); m = _par_()
    for n, (e, o, u) in enumerate(tips):
        q = (n*7+k) % 5
        if q < 2 and u < .97: s = R.uniform(.062, .085)*(1-.25*u); c = e+o*.02-Z*(s*1.25+.02); ball(s, p.balls[n % 4], c, n=14); cyl(s*.26, s*.3, p.gold, (c.x, c.y, c.z+s*.9), n=8, bevel=.004)
        elif q in (2, 4): w = m@(e+o*.03+Z*.03); BULBS.append((w.x, w.y, w.z, (n+k) % 5, .046))
    with G((0, -.02, H+.12)): star(.24, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), k=5)
    c = m@Vector((0, 0, H+.12)); BULBS.append((c.x, c.y, c.z, 6, .5)); snowcap((-.5, 0, 0), (.5, .1, 0), 1.0, .16, p.snow, n=10)

def fire_basket(p):
    for i in range(10): a = 6.2832*i/10; tube([(.17*math.cos(a), .17*math.sin(a), .16), (.24*math.cos(a), .24*math.sin(a), .34), (.30*math.cos(a), .30*math.sin(a), .56)], .014, p.iron, 6)
    for r, z in ((.18, .17), (.245, .35), (.30, .55)): torus(r, .018, p.iron, (0, 0, z), n=28, m=7)
    cyl(.17, .03, p.iron, (0, 0, .15), n=18)
    for i in range(4): a = 6.2832*(i+.5)/4; tube([(.13*math.cos(a), .13*math.sin(a), .17), (.25*math.cos(a), .25*math.sin(a), 0)], .02, p.iron, 6)
    logs = M('#5f3f2b', '#a27750', 'wood', 1.6)
    for x, y, a, b, L in ((0, 0, 20, 62, .5), (.05, .03, 140, 58, .5), (-.05, .04, 255, 60, .46), (.02, -.05, 310, 66, .44), (0, .05, 80, 70, .4)):
        with G((x, y, .40), (0, b-90, a)): cyl(.045, L, logs, (-L/2, 0, 0), (0, 90, 0), n=9)
    torus(.38, .07, p.snow, (0, 0, .0), n=26, m=8, wob=.3)

def bench(p, w=1.5):
    for i in range(3): box((w, .13, .045), p.honey, (0, -.15+.15*i, .42), bevel=.015, grain=0)
    for i in range(3): box((w, .035, .12), p.honey, (0, .23+.035*i, .58+.145*i), (-14, 0, 0), bevel=.013, grain=0)
    for sx in (-1, 1):
        x = sx*(w/2-.16); tube([(x, -.18, 0), (x, -.19, .22), (x, -.15, .39), (x, .18, .39)], .024, p.iron, 7); tube([(x, .22, 0), (x, .17, .25), (x, .19, .42), (x, .33, .95)], .024, p.iron, 7); tube([(x, -.17, .40), (x, -.19, .60), (x, -.10, .66), (x, .24, .64)], .02, p.iron, 7)
    snowcap((-w/2+.03, .31, .965), (w/2-.03, .31, .965), .10, .08, p.snow, over=.02, n=18, m=8, seed=3); snowcap((-w/2+.02, .0, .445), (w/2*.1, .0, .445), .34, .10, p.snow, over=.02, n=12, seed=5)

def fence(p, pts, step=1.05, h=.62, lights=0):
    """posts with two rails along points on the ground, a fir garland on top"""
    L = sum((Vector(b)-Vector(a)).length for a, b in zip(pts, pts[1:])); n = max(1, round(L/step)); q = [at(pts, i/n)[0] for i in range(n+1)]
    for i, c in enumerate(q): cyl(.062, h+.08, p.oak, c-Z*.05, r2=.055, n=12, bevel=.02); ball(.085, p.snow, c+Z*(h+.035), (1, 1, .62), 12)
    for a, b in zip(q, q[1:]):
        d = b-a; l = math.hypot(d.x, d.y); az = math.degrees(math.atan2(d.y, d.x)); el = -math.degrees(math.atan2(d.z, l)); c = (a+b)/2
        for z in (.24, .47): box((d.length-.04, .045, .10), p.honey, c+Z*z, (0, el, az), bevel=.016, seg=1, grain=0)
        snowcap(a+d*.08+Z*.52, b-d*.08+Z*.52, .06, .05, p.snow, over=.012, n=7, m=6, seed=int(c.x*7) % 9)
        s = sag(a+Z*(h-.02), b+Z*(h-.02), .13, 10); garland(s, .05, p.pine, n=int(d.length*62), L=.10, w=.026)
        if lights: string(s, lights, .04, int(c.x*3) % 5, drop=.04)
