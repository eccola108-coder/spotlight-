"""What Santa uses (task 6) and the tokens for the pockets of the week calendar.
python santa_things.py preview <out> [names] | python santa_things.py make <out.npz>
Held things: glass, biscuit, biscuit2 (one bite taken), guitar (along x, neck to +x, strings to -y): the origin is the middle, for the guitar the middle of its body.
Tokens: tmilk, tbiscuit, tguitar, tsmile: flat, up to .36 high, foot at z = 0, they look to -y."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import toys
from window_toys import pal as pal_, curve, box
def pal():
    p = pal_(); p.milk = M('#efe7d8', '#fffaf0', 'clay', 1, gloss=.75); p.glas = M('#a9c6d2', '#cfe3ea', 'clay', 1, gloss=.8); p.bake = M('#b9773a', '#dfa563', 'felt', 5, sheen=.2); p.choc = M('#3d2219', '#5e3829', 'clay', 1, gloss=.45)
    p.honey = M('#bd7a38', '#e2a75c', 'wood', 2.2, gloss=.5); p.sun = M('#d99a3c', '#f2c069', 'felt', 2, sheen=.4); p.ray = M('#cf7a36', '#eb9f5c', 'clay', 1, sheen=.3); return p

def milk(p, h, r, n, fy=1.0):
    """a glass of milk, its foot at z = 0"""
    q = lambda z: r*(.80+.20*z/h); s = (1, fy, 1); b = h*.075
    lathe([(0, 0), (q(0)*.90, 0), (q(0), h*.02), (q(b), b)], p.glas, n=n, sc=s, smooth=60); lathe([(q(b), b), (q(h*.5), h*.5), (q(h*.80), h*.80)], p.milk, n=n, sc=s)
    lathe([(q(h*.80), h*.80), (q(h*.97), h*.97), (q(h)-r*.03, h), (q(h)-r*.10, h*.975), (q(h*.8)-r*.10, h*.80)], p.glas, n=n, sc=s, smooth=70); lathe([(q(h*.8)-r*.08, h*.815), (r*.5, h*.808), (0, h*.808)], p.milk, n=n, sc=s)
def cookie(p, r, d, n, bites=(), drops=(), back=(), m=8):
    """round, a little uneven, its middle in the origin; bites: (x, z, radius) of the teeth marks"""
    def rim(a):
        R_ = r*(.965+.022*math.sin(5*a+1)+.013*math.sin(9*a))
        for x, z, q in bites:
            c, s = math.cos(a), math.sin(a); b = x*c+z*s; k = b*b-(x*x+z*z)+q*q
            if k > 0 and b > 0: R_ = min(R_, b-math.sqrt(k))
        return R_
    P = []
    for i in range(n): a = 6.28318*i/n; R_ = rim(a); P.append([(R_*f*math.cos(a), y*d, R_*f*math.sin(a)) for f, y in ((0, -.56), (.45, -.54), (.82, -.44), (.965, -.22), (1, .06), (.95, .34), (.78, .44), (0, .46))])
    grid_surface(P, p.bake, cu=True)
    for L, sg in ((drops, -1), (back, 1)):
        for k, (x, z) in enumerate(L):
            if all(math.hypot(x*r-bx, z*r-bz) > bq+r*.08 for bx, bz, bq in bites): ball(r*(.115+.02*(k % 3)), p.choc, (x*r, sg*d*.47, z*r), (1, .62, 1), n=m)
DROPS = [(.0, .02), (-.42, .30), (.05, .62), (.52, .22), (.38, -.36), (-.20, -.42), (-.66, -.14), (-.38, .70), (.12, -.76)]; BACK = [(0, .02), (-.3, .3), (.35, .2), (.0, -.42), (.55, -.4), (-.55, -.3)]

def guitar(p, L, W, D, neck, n=44, k=1.0, frets=6, strings=5, pegs=3):
    """body L long and W wide along x, its middle in the origin; neck = length of the free neck; k = thickness of the small parts"""
    hw = lambda t: W/2*(np.interp(t, *zip(*OUT_))); OUT_ = [(0, 0), (.02, .34), (.06, .58), (.13, .82), (.22, .96), (.31, 1.0), (.41, .92), (.51, .74), (.59, .655), (.67, .69), (.76, .765), (.85, .74), (.92, .60), (.97, .38), (1, 0)]
    Q = [Vector((-L/2+L*t, 0, W/2*w)) for t, w in OUT_]; top = curve(Q, n//2+1); C = [(q.x, q.z) for q in top]+[(q.x, -q.z) for q in reversed(top[1:-1])]; mid = -L/2+L*.36
    def slab(s, y, d, m, bv): prism([(mid+(x-mid)*s, z*s) for x, z in C], d, m, (0, y, 0), bevel=bv, seg=2)
    slab(1, -D/2, D, p.oak, D*.16); slab(.955, -D/2-.004*k, .012*k, p.honey, .003*k); f = -D/2-.004*k
    hx = L*.125; cyl(W*.170, .004*k, p.cream, (hx, f+.001, 0), (90, 0, 0), n=24, bevel=.001); cyl(W*.140, .0055*k, p.dark, (hx, f+.001, 0), (90, 0, 0), n=24, bevel=.001)
    bx = -L*.24; box((.030*k, .016*k, W*.40), p.dark, (bx, f-.006*k, 0), bevel=.005*k)
    e = L/2+neck; nx = L*.30; box((e-nx, .040*k, W*.140), p.oak, ((e+nx)/2, f+.006*k, 0), bevel=.010*k); box((e-nx+.004, .012*k, W*.150), p.dark, ((e+nx)/2, f-.014*k, 0), bevel=.003*k)
    for i in range(frets): x = nx+(e-nx)*(1-(1-(i+.6)/(frets+.4))**1.15); box((.0055*k, .005*k, W*.150), p.gold, (x, f-.021*k, 0), bevel=.001, seg=1)
    HL = .125*k; hh = W*.115; hd = [(0, -hh*.70), (HL*.18, -hh*1.25), (HL*.86, -hh*1.45), (HL, -hh*.85), (HL*.93, 0), (HL, hh*.85), (HL*.86, hh*1.45), (HL*.18, hh*1.25), (0, hh*.70)]; prism(hd, .026*k, p.honey, (e-.004, f-.010*k, 0), (0, 0, -7), bevel=.006*k, seg=2); box((.012*k, .022*k, W*.155), p.cream, (e, f-.016*k, 0), bevel=.003*k)
    for i in range(pegs):
        for s in (-1, 1): x = e+HL*(.24+.25*i); cyl(.0065*k, .030*k, p.gold, (x, f+.006*k, s*hh*1.15), (0 if s > 0 else 180, 0, 0), n=8, bevel=.001); ball(.0135*k, p.cream, (x, f+.006*k, s*(hh*1.15+.034*k)), (.75, .55, 1.0), n=8)
    for i in range(strings): z = (i-(strings-1)/2)/(max(1, strings-1))*W*.105; tube([(bx, f-.016*k, z*1.25), (e, f-.0265*k, z), (e+HL*(.30+.12*i), f-.016*k, z*.9)], .0021*k, p.white, 4, caps=False)

def t_glass(p):
    with G((0, 0, -.10)): milk(p, .20, .060, 26)
def t_biscuit(p): cookie(p, .075, .026, 40, (), DROPS, BACK)
def t_biscuit2(p): cookie(p, .075, .026, 84, ((.075, .040, .021), (.048, .066, .021), (.080, .008, .018)), DROPS, BACK)
def t_guitar(p): guitar(p, .44, .33, .085, .385)
def t_tmilk(p):
    milk(p, .295, .118, 28, .42); q = [Vector((.010, .0, .225)), Vector((.052, 0, .325)), Vector((.060, 0, .338)), Vector((.074, 0, .344)), Vector((.128, 0, .352))]                  # with a drinking straw
    tube(q, .0105, p.white, 9)
    for t in (.36, .58, .80, .97): c = q[0].lerp(q[1], t); d = (q[1]-q[0]).normalized()*.009; tube([c-d, c+d], .0118, p.red, 9)
    for t in (.35, .80): c = q[3].lerp(q[4], t); d = (q[4]-q[3]).normalized()*.008; tube([c-d, c+d], .0118, p.red, 9)
def t_tbiscuit(p):
    with G((0, 0, .207)): cookie(p, .152, .050, 44, (), DROPS, (), 10)
def t_tguitar(p):
    with G((-.026, 0, .122), (0, -76, 0)): guitar(p, .235, .215, .055, .070, 36, .78, 3, 4, 2)
def t_tsmile(p):
    c = .207
    for i in range(12): a = 6.28318*(i+.5)/12; r = .124; ball(.030, p.ray, (r*math.cos(a), .008, c+r*math.sin(a)), (.92, .55, 1.0), n=12, rot=(0, 0, 0))
    ball(.112, p.sun, (0, 0, c), (1, .34, 1), n=30); y = lambda x, z, q=0: -.112*.34*math.sqrt(max(.02, 1-(x*x+z*z)/.112**2))-q
    for s in (-1, 1):
        ball(.0145, p.dark, (s*.036, y(.036, .024), c+.024), (1, .45, 1.3), n=12); ball(.0046, p.white, (s*.036-.004, y(.036, .03, .0062), c+.032), (1, .5, 1), n=6); ball(.0175, p.blush, (s*.066, y(.066, -.018, -.002), c-.018), (1, .30, .82), n=12)
        tube(curve([(s*.024, y(.024, .061, .001), c+.061), (s*.038, y(.038, .063, .001), c+.063), (s*.052, y(.052, .052, .001), c+.052)], 6), .0036, p.dark, 5)
    tube(curve([(x, y(x, z, .001), c+z) for x, z in ((-.046, -.020), (-.028, -.040), (0, -.048), (.028, -.040), (.046, -.020))], 13), .0062, p.red, 6)

ITEMS = dict(glass=t_glass, biscuit=t_biscuit, biscuit2=t_biscuit2, guitar=t_guitar, tmilk=t_tmilk, tbiscuit=t_tbiscuit, tguitar=t_tguitar, tsmile=t_tsmile); ORG = {n: (k*2.5, 0, 0) for k, n in enumerate(ITEMS)}
def build(only=None):
    reset(); p = pal()
    for n, f in ITEMS.items():
        if only is None or n in only:
            with G(ORG[n]), using(isl=n): f(p)
if __name__ == '__main__':
    if sys.argv[1] == 'make': build(); toys.shade(sys.argv[2], ORG, {}); sys.exit()
    names = sys.argv[3].split(',') if len(sys.argv) > 3 else list(ITEMS); build(set(names)); world('#6a7cab', .7)
    for n in names:
        o = ORG[n]; z = .18 if n[0] == 't' else 0; w = dict(glass=.36, guitar=1.25).get(n, .28 if n[0] == 'b' else .5); a = area((o[0]-1.6, o[1]-3.2, 2.6), (o[0], o[1], z), (.9, .9), 95, '#ffe6c6')
        shot(f'{sys.argv[2]}_{n}.png', (o[0]+(.26 if n == 'guitar' else 0), o[1], z), dict(guitar=-14).get(n, -10), 12, w*2.3, samples=int(os.environ.get('SPP', 16)), res=(420, 380)); bpy.data.objects.remove(a)
