"""The ginger cat, sculpted from smooth blended shapes (signed distances -> marching cubes), a felt toy with a big head.
python cat.py <out.npz>. Axes: x right (as we see the cat), y up, z towards the viewer; metres; origin on the floor."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *

# ---------- shapes ----------
def head(p):                                                   # origin: neck
    q = p-V(0, .235, .02); d = ell(q, (0, .0, 0), (.315, .25, .245)); s = p*V(1, 1, 1); ax = np.abs(p[..., 0]); m = np.stack([ax, p[..., 1], p[..., 2]], -1)
    d = su_(d, ell(m, (.17, .16, .09), (.14, .115, .125)), .08)                                       # cheeks
    d = su_(d, ell(m, (.052, .152, .235), (.075, .056, .055)), .035)                                  # muzzle
    d = su_(d, ell(p, (0, .1, .2), (.055, .04, .05)), .04)                                            # chin
    ear = np.maximum(cap(m, (.172, .355, -.01), (.262, .54, -.03), .116, .026), -cap(m, (.183, .375, .085), (.262, .53, .04), .072, .008)); ear = np.maximum(ear, np.abs(p[..., 2]+.012-.0)-.062); d = su_(d, ear, .035)
    d = -su_(-d, ell(m, (.128, .245, .262), (.07, .08, .034)), .02)                                  # shallow eye sockets
    tuft = [cap(p, (x, .455, .06), (x*1.5+.0, .515-abs(x)*.5, .075), .026, .006) for x in (-.05, 0, .05)]; return su_(d, blend(tuft, .02), .03)
def body_sit(p):
    m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = blend([ell(p, (0, .2, -.06), (.215, .2, .2)), ell(p, (0, .34, .0), (.155, .16, .14)), ell(p, (0, .26, .08), (.14, .14, .1))], .1)
    d = su_(d, ell(m, (.17, .125, .015), (.095, .13, .155)), .045)                                    # thighs
    d = su_(d, blend([cap(m, (.075, .27, .1), (.083, .05, .155), .062, .05), ell(m, (.085, .038, .185), (.062, .043, .07))], .03), .03)
    d = su_(d, ell(m, (.19, .034, .13), (.062, .038, .085)), .022); return np.maximum(d, -(p[..., 1]-.001))
def body_loaf(p):
    m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = blend([ell(p, (0, .145, -.13), (.245, .16, .25)), ell(p, (0, .15, .06), (.2, .15, .17))], .12)
    d = su_(d, ell(m, (.19, .1, -.16), (.1, .115, .16)), .05); d = su_(d, blend([cap(m, (.1, .07, .1), (.075, .045, .235), .058, .05), ell(m, (.075, .042, .26), (.06, .043, .062))], .03), .03); return np.maximum(d, -(p[..., 1]-.001))
# standing and walking: a body on four legs. Joints of a leg: shoulder or hip, elbow or knee, wrist (page: world.js moves the same joints)
LEGS = [[(sx*.088, .295, .145), (sx*.088, .172, .112), (sx*.088, .052, .145)] for sx in (-1, 1)]+[[(sx*.108, .275, -.165), (sx*.112, .168, -.118), (sx*.106, .052, -.195)] for sx in (-1, 1)]
def body_walk(p):
    m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); d = blend([ell(p, (0, .335, -.155), (.168, .15, .185)), ell(p, (0, .345, .06), (.155, .145, .175)), ell(p, (0, .40, .145), (.12, .115, .115))], .1)
    f, h = LEGS[1], LEGS[3]; d = su_(d, blend([cap(m, f[0], f[1], .066, .056), cap(m, f[1], f[2], .056, .048), ell(m, (.088, .036, .168), (.056, .039, .066))], .03), .045)
    d = su_(d, ell(m, (.112, .235, -.165), (.082, .115, .108)), .045); d = su_(d, blend([cap(m, h[1], h[2], .06, .046), ell(m, (.106, .034, -.172), (.054, .037, .066))], .03), .035); return np.maximum(d, -(p[..., 1]-.001))
def skin(v):
    """which bones carry each point: 0 hips, 1 chest, then three per leg (upper, lower, paw)"""
    def seg(a, b): a, b = V(*a), V(*b); pa, ba = v-a, b-a; h = np.clip((pa@ba)/(ba@ba), 0, 1); return np.linalg.norm(pa-h[:, None]*ba, axis=1)
    D = [seg((0, .345, -.28), (0, .345, -.10))-.15, seg((0, .36, .0), (0, .39, .16))-.145]; t = ss(-.13, .05, v[:, 2]); far = 9*np.ones(len(v))
    for k, (a, b, c) in enumerate(LEGS):
        side = np.sign(c[0])*v[:, 0] > -.004; r = (.066, .05, .05) if k < 2 else (.088, .053, .05); toe = (c[0], .036, c[2]+.05)
        for (p, q), rr in zip(((a, b), (b, c), (c, toe)), r): D.append(np.where(side, seg(p, q)-rr, far))
    D = np.array(D).T; T = D[:, :2].min(1); D[:, 0] = T-.0; D[:, 1] = T; w = np.exp(-(D-D.min(1, keepdims=True))/.018); w[:, 0] *= 1-t; w[:, 1] *= t
    for k in range(4): w[:, 2+k*3] *= 1-ss(.27, .36, v[:, 1]); w[:, 3+k*3] *= 1-ss(.2, .26, v[:, 1]); w[:, 4+k*3] *= 1-ss(.055, .10, v[:, 1])
    w[:, :2] *= ss(.10, .19, v[:, 1])[:, None]+1e-6; i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); q /= q.sum(1, keepdims=True); return i, q
def tail_of(P, r0, r1):
    C = curve(P, 36)
    def f(p):
        d = np.full(p.shape[:-1], 9.0); n = len(C)-1
        for i in range(n): t = i/n; d = np.minimum(d, cap(p, C[i], C[i+1], r0+(r1-r0)*t, r0+(r1-r0)*(t+1/n)))
        return d
    return f, C

# ---------- fur colours ----------
GIN, STR, CRE, PIN, DRK = L_('e08a3e'), L_('b85f26'), L_('fdf0dc'), L_('eba79a'), L_('5a3426')
def col_head(v, n):
    x, y, z = v.T; ax = np.abs(x); c = np.repeat(GIN[None], len(v), 0)*(1+.07*noise(v, 9, 1))[:, None]; w = .012*noise(v, 30, 2)
    f = ss(.0, .12, z)
    st = (1-ss(.013, .024, ax+w-.004*0))*ss(.325, .35, y+w)*f                                          # stripes on the forehead
    st = np.maximum(st, (1-ss(.012, .023, np.abs(ax-.066-.25*(y-.4))+w))*ss(.35, .375, y+w)*f); st = np.maximum(st, (1-ss(.42, .5, y))*0)
    for k, yy in enumerate((.235, .175)): st = np.maximum(st, (1-ss(.011, .022, np.abs(y-yy-.35*(ax-.26))+w))*ss(.235, .27, ax))
    st = np.maximum(st, ss(.0, .5, np.sin(y*46+ax*9))*ss(.02, -.08, z)*.9*(1-ss(.42, .47, y))); c = lerp(c, STR, st)
    mz = np.sqrt(((ax-.05)/.112)**2+((y-.135)/.082)**2)+w*2; m = (1-ss(.85, 1.08, mz))*ss(.1, .15, z); m = np.maximum(m, (1-ss(.02, .05, ax*(1+0*y)+w*.6+.10*(y-.18)))*(1-ss(.27, .32, y))*ss(.15, .2, z)); m = np.maximum(m, (1-ss(.075, .11, y+w))*ss(.0, .08, z)); c = lerp(c, CRE, m)
    ie = -cap(np.stack([ax, y, z], -1), (.183, .372, .085), (.262, .53, .04), .078, .012); c = lerp(c, PIN, ss(-.004, .006, ie)*ss(-.05, -.0, z)*ss(.36, .39, y)); return c
def col_body(v, n, loaf=False):
    x, y, z = v.T; ax = np.abs(x); c = np.repeat(GIN[None], len(v), 0)*(1+.07*noise(v, 8, 4))[:, None]; w = .012*noise(v, 26, 5)
    s = ss(.25, .75, np.sin((z*30 if loaf else (y*24-z*17))+w*50))*ss(.075, .12, ax)*(1-ss(.1, .2, z)) if not loaf else ss(.25, .75, np.sin(z*34+w*50))*ss(.06, .1, y)*(1-ss(.0, .08, z)); c = lerp(c, STR, s*.92)
    b = (1-ss(.085, .115, ax+w))*ss(.02, .07, z)*ss(.09, .14, y); paw = (1-ss(.062, .082, y+w))*ss(.06 if not loaf else .1, .13 if not loaf else .17, z); return lerp(c, CRE, np.maximum(b, paw))
def col_walk(v, n):
    x, y, z = v.T; ax = np.abs(x); c = np.repeat(GIN[None], len(v), 0)*(1+.07*noise(v, 8, 4))[:, None]; w = .012*noise(v, 26, 5)
    s = ss(.25, .75, np.sin(z*34+w*50+y*4))*ss(.20, .27, y)*(1-ss(.06, .14, z)); s = np.maximum(s, ss(.3, .8, np.sin(y*52+w*40))*(1-ss(.20, .26, y))*ss(.09, .11, y)*ss(-.02, -.05, z)*.8); c = lerp(c, STR, s*.92)
    b = (1-ss(.07, .10, ax+w))*ss(.09, .16, z)*ss(.2, .26, y); b = np.maximum(b, (1-ss(.045, .075, ax+w))*(1-ss(.205, .235, y+w))*ss(.15, .19, y)); paw = 1-ss(.066, .086, y+w); return lerp(c, CRE, np.maximum(b, paw))
def col_tail(v, C):
    d = np.linalg.norm(v[:, None]-C[None], axis=2).argmin(1)/(len(C)-1); c = np.repeat(GIN[None], len(v), 0); c = lerp(c, STR, ss(.2, .7, np.sin(d*30))*(1-ss(.78, .8, d))); return lerp(c, CRE, ss(.8, .84, d)), d

def fur_len(v):
    ax = np.abs(v[:, 0]); e = np.sqrt(((ax-.126)/.075)**2+((v[:, 1]-.243)/.085)**2); m = np.sqrt((v[:, 0]/.11)**2+((v[:, 1]-.155)/.06)**2)
    return np.where(v[:, 2] > .1, ss(1.02, 1.5, e)*(.12+.88*ss(.8, 1.5, m)), 1).astype('f4')
HS, HL, HW = V(0, .425, 0), V(0, .235, .1), V(0, .425, .185); flo = lambda p: p[..., 1]
scene = dict(sit=lambda p: np.minimum(np.minimum(body_sit(p), head(p-HS)), flo(p)), loaf=lambda p: np.minimum(np.minimum(body_loaf(p), head(p-HL)), flo(p)), walk=lambda p: np.minimum(np.minimum(body_walk(p), head(p-HW)), flo(p)))
parts = {}
def put(name, v, n, f, c, **k): parts[name] = dict(v=v.astype('f4'), n=n.astype('f4'), f=f.astype('i4'), c=np.clip(c, 0, 1).astype('f4'), **k); print(name, len(v), len(f))
v, n, f = grid(head, (-.42, .0, -.32), (.42, .66, .36), .016); put('head', v, n, f, col_head(v, n), a=ao(v+HS, n, lambda p: np.minimum(head(p-HS), body_sit(p))), l=fur_len(v))
v, n, f = grid(body_sit, (-.34, -.02, -.34), (.34, .54, .32), .016); put('sit', v, n, f, col_body(v, n), a=ao(v, n, scene['sit']))
v, n, f = grid(body_loaf, (-.38, -.02, -.46), (.38, .36, .38), .016); put('loaf', v, n, f, col_body(v, n, True), a=ao(v, n, scene['loaf']))
v, n, f = grid(body_walk, (-.26, -.02, -.42), (.26, .56, .36), .0145); si, sw = skin(v); put('walk', v, n, f, col_walk(v, n), a=ao(v, n, scene['walk']), si=si.astype('u1'), sw=sw.astype('f4'))
for nm, P in (('tailW', [(.0, .37, -.27), (.0, .44, -.40), (.0, .58, -.475), (.0, .74, -.475), (.0, .87, -.41), (.0, .92, -.32)]), ('tailS', [(.02, .1, -.2), (.16, .07, -.27), (.31, .06, -.14), (.34, .055, .04), (.29, .055, .18), (.22, .06, .27)]), ('tailU', [(.0, .1, -.2), (.08, .1, -.33), (.24, .17, -.37), (.36, .33, -.33), (.37, .5, -.27), (.29, .6, -.24)]), ('tailL', [(.02, .1, -.33), (.2, .07, -.38), (.33, .06, -.2), (.34, .055, 0), (.29, .055, .14)])):
    g, C = tail_of(P, .052, .044); lo, hi = C.min(0)-.08, C.max(0)+.08; v, n, f = grid(g, lo, hi, .017); c, t = col_tail(v, C); B = dict(tailL=body_loaf, tailW=body_walk).get(nm, body_sit); put(nm, v, n, f, c, t=t.astype('f4'), a=ao(v, n, lambda p: np.minimum(np.minimum(g(p), B(p)), flo(p))))

# two paws over the edge of the box; origin: middle of the edge
def paws(p): m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return blend([cap(m, (.15, -.02, -.1), (.155, .035, -.02), .05, .05), cap(m, (.155, .035, -.02), (.157, .012, .055), .052, .046), ell(m, (.157, -.012, .062), (.055, .05, .036))], .03)
v, n, f = grid(paws, (-.27, -.12, -.2), (.27, .13, .15), .0145); m = ss(-.03, .0, v[:, 2]+.01*noise(v, 30, 1)); put('paws', v, n, f, lerp(np.repeat(GIN[None], len(v), 0), CRE, m), a=ao(v, n, lambda p: np.minimum(paws(p), np.maximum(np.maximum(np.abs(p[..., 2])-.018, p[..., 1]+.012), -9*0-9))))

# ---------- smooth hard parts: nose, mouth, scarf, whiskers, paw lines ----------
class Mesh(Mesh):
    def done(s, name, **k): v, n, f, c, uv = s.all(); put(name, v, n, f, c, uv=uv, **k)

F = Mesh()                                                      # face: moves with the head
def nosef(p): m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); return blend([ell(m, (.014, .1965, .284), (.021, .0135, .014)), ell(p, (0, .183, .285), (.011, .013, .012))], .012)
v, n, f = grid(nosef, (-.05, .15, .25), (.05, .225, .32), .0045); F.add(v, n, f, L_('c9655c'))
def line(P, r, c, lift=.0015, rad=None): q, g = project(curve(P, 36), head); F.tube(q+g*lift, r, c, 8, rad=rad)
taper = lambda t: .45+.55*np.sin(np.pi*min(1, max(0, t)))**.5
line([(0, .172, .3), (0, .16, .3), (0, .15, .3)], .0052, DRK, .0035)
for s in (-1, 1): line([(0, .152, .3), (s*.012, .137, .3), (s*.036, .127, .3), (s*.062, .134, .29), (s*.076, .15, .28)], .0056, DRK, .0035, taper)
for s in (-1, 1):                                               # whiskers
    for k, (y, dy) in enumerate(((.178, .035), (.158, .0), (.138, -.035))):
        q, g = project([(s*.095, y, .27)], head); a = q[0]; P = curve([a-g[0]*.01, a+V(s*.09, dy*.55+.004, .035), a+V(s*.2, dy*1.25-.012, .02)], 16); F.tube(P, .0036, L_('fff6e6'), 5, rad=lambda t: 1-.8*t)
    for k, (x, y) in enumerate(((.05, .168), (.07, .152), (.052, .145))): q, g = project([(s*x, y, .29)], head); F.ball(q[0], (.0045, .0045, .0035), L_('b98a6c'), 6)
F.done('face')

# eyes: a shallow lens with its own coordinates (-1..1), the page paints iris, light and eyelid
E = Mesh()
for s in (-1, 1):
    m = 18; u = np.linspace(-1, 1, m*2+1); U, W = np.meshgrid(u, u); r = np.maximum(np.abs(U), np.abs(W)); rr = np.sqrt(U**2+W**2)+1e-9; X, Y = U*r/rr, W*r/rr; p = np.stack([s*.126+X*.075, .243+Y*.085, np.full_like(X, .3)], -1).reshape(-1, 3); q, g = project(p*V(1, 1, 1), lambda a: ell(np.stack([np.abs(a[..., 0]), a[..., 1], a[..., 2]], -1), (.105, .24, .10), (.17, .17, .1575)))
    q[:, :2] = p[:, :2]; ax = (np.abs(q[:, 0])-.105)/.17; ay = (q[:, 1]-.24)/.17; q[:, 2] = .10+.1575*np.sqrt(np.maximum(.02, 1-ax**2-ay**2)); N = np.stack([ax/.17*np.sign(q[:, 0]), ay/.17, (q[:, 2]-.10)/.1575**2], -1); N /= np.linalg.norm(N, axis=1, keepdims=True); k = m*2+1; t = []
    for i in range(k-1):
        for j in range(k-1): a = i*k+j; t += [(a, a+1, a+k+1), (a, a+k+1, a+k)]
    E.add(q, N, t, V(s*.5+.5, 0, 0), np.stack([X, Y], -1).reshape(-1, 2))
E.done('eyes')

def scarf(name, y, rx, rz, z0, tail):
    S = Mesh(); a = np.linspace(0, 2*np.pi, 64, endpoint=False); red = V(1, 1, 1)
    for dy, dr, r in ((0, .0, .05), (.028, -.012, .043)): S.tube(np.stack([(rx+dr)*np.sin(a), y+dy+.012*np.sin(a*3+dy*90)+.02*np.cos(a)*-1, z0+(rz+dr)*np.cos(a)], -1), r, red, 14, closed=True, vscale=1)
    S.ball((.07, y-.012, z0+rz+.035), (.05, .046, .042), red, 14)
    for P, w in tail: S.tube(curve(P, 24), .05, red, 12, flat=.3, up=V(0, 0, 1), vscale=1); e = np.array(P[-1]); d = np.array(P[-1])-np.array(P[-2]); d /= np.linalg.norm(d); [S.tube([e+V(x, 0, 0), e+V(x*1.1, 0, .004)+d*.045], .0085, V(0, 0, 0), 6) for x in np.linspace(-.042, .042, 6)]
    S.done(name)
scarf('scarfS', .405, .142, .13, .015, [([(.075, .39, .16), (.1, .33, .2), (.115, .26, .205), (.125, .2, .2)], 1), ([(.06, .39, .16), (.045, .34, .2), (.035, .29, .21), (.03, .245, .213)], 1)])
scarf('scarfL', .245, .15, .13, .115, [([(.075, .23, .26), (.12, .17, .29), (.16, .09, .29), (.18, .035, .28)], 1), ([(.06, .23, .26), (.04, .18, .3), (.03, .13, .315), (.03, .095, .325)], 1)])
# a sleigh bell on the scarf; origin: the little ring it hangs on
J = Mesh(); gold = L_('e3ab4a')
def bellf(p): q = p-V(0, -.043, 0); d = np.linalg.norm(q, axis=-1)-.036; d = su_(d, np.maximum(np.linalg.norm(q[..., [0, 2]], axis=-1)-.0405, np.abs(q[..., 1])-.004), .004); slot = np.maximum(np.maximum(np.abs(q[..., 0])-.0042, q[..., 1]+.008), np.abs(q[..., 2])-.06); hole = np.linalg.norm(p*V(1, 1, 1)-V(0, -.053, .036), axis=-1)-.0085; hole2 = np.linalg.norm(p-V(0, -.053, -.036), axis=-1)-.0085; return np.maximum(np.maximum(np.maximum(d, -slot), -hole), -hole2)
v, n, f = grid(bellf, (-.05, -.09, -.05), (.05, .005, .05), .0034); q = np.linalg.norm(v-V(0, -.043, 0), axis=1); J.add(v, n, f, np.where((q < .0335)[:, None], L_('5a3a18'), gold)); a = np.linspace(0, 2*np.pi, 18, endpoint=False); J.tube(np.stack([.0*a, .0+.0125*np.cos(a), .0125*np.sin(a)], -1), .0042, gold, 7, closed=True, up=V(1, 0, 0)); J.done('bell')
np.savez(sys.argv[1], **{f'{k}_{a}': b for k, p in parts.items() for a, b in p.items()}); print('saved')
