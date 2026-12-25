"""Who is who: hair, clothes, colours."""
from body import *
def hair_boy(H, name, col, dark, seed=1, sweep=.75, part=.022, fringe=.070, sides=.012, back=-.075, vol=.026, wild=.22, guides=300, kids=90, scalp='#4a2216', length=.125):
    m = hairmat(name, col, dark)
    def flow(p, t):
        d = p - A(part, .055, .165); d[:, 2] *= .6; F = norm(d); fr = ss(.02, -.10, p[:, 1])[:, None]; return norm(F + fr * A(sweep, -.10, -.25) + A(0, 0, -.35) * ss(.12, .02, p[:, 2])[:, None])
    def ln(p): side = min(1, abs(p[0]) / .11); fr = ss(.02, -.06, p[1]); z = fr * (fringe - .035 * side) + (1 - fr) * (sides if p[1] < .05 else back); return float(np.clip((p[2] - z) * 1.25 + .012, .030, length))
    groom(H, 'hair', m, hairline, flow, ln, lambda p: .010 + (vol - .010) * (p[2] > .08), guides=guides, kids=kids, wild=wild, spread=.0145, clump=.93, seed=seed, maxd=.042)
def hairline(p): return (p[:, 2] > .092 - .30 * np.clip(p[:, 1] + .06, 0, .3) - .10 * np.clip(np.abs(p[:, 0]) - .07, 0, 1)) & ~((np.abs(p[:, 0]) > .108) & (p[:, 1] < -.012) & (p[:, 2] < .045)) & (p[:, 2] > -.085) & ~((np.abs(p[:, 0]) > .112) & (np.abs(p[:, 1] - .010) < .030) & (p[:, 2] < .022))
def scalp(col, line=hairline): return lambda P, c, h: np.where((line(P) & (np.abs(h.base(P)) < .012))[:, None], lin(col), c)
def slice_at(tip, to, face, k=1.0, **o):
    """tip point, direction from the tip to the crust, where the toppings look"""
    y = -norm(A(*to)); z = A(*face); z = norm(z - y * (z @ y)); M = np.eye(4); M[:3, :3] = np.stack([np.cross(y, z), y, z], 1) * k; M[:3, 3] = tip; slice_(M, **o); return M
HOLD = dict(curl=[(10, 10, 8), (8, 10, 8), (8, 10, 8), (10, 12, 10)], spread=5, thumb=((.60, .20, .78), (.95, -.22, .06)), tl=1.2)
def hold_slice(M, side, k=1.0, off=0., turn=0):
    """the hand comes from below: fingers behind the slice, the thumb on the crust"""
    R = M[:3, :3] / k; d, n = R[:, 1], R[:, 2]; c = M[:3, 3] - d * SL * k + R[:, 0] * off; a = np.radians(turn); d = d * np.cos(a) + np.cross(n, d) * np.sin(a); return c - d * .052 - n * .024, frame(d, n, side)
def tony(eat=1):
    p = Person(lean=3, tilt=0); H = Head(p.head_o, rot(2, -3, -7), mouth='open', mw=.031, mh=.026, mz=-.060, eye='#6b4524', hair='#7a3a20', paint=scalp('#4a2216'), gaze=(-.10, -.10), chew=(.0, .004)); hair_boy(H, 'tonyhair', '#b05c36', '#6a301a')
    m = H.world(A(-.004, -.128, -.080)[None])[0]; M = slice_at(m + A(-.050, -.008, -.010), (-.86, .46, -.50), (-.30, -1, .18), bite=1.0, k=1.16, held=1); w, F = hold_slice(M, 'R', 1.16, turn=26); p.arm('R', w, (-1, .3, -.6)); p.arm('L', (.075, -.185, .100), (1, .1, -.2)); FL = frame((-.93, -.34, -.08), (-.05, -.10, -1), 'L')
    p.top('tonytop', '#aab4d6', sleeve=1.92, cuff='#aab4d6', m=M_cloth('tonytop', '#aab4d6', bump=('knit', 210, .55, .0016))); p.skinarm('R', F, HOLD); p.skinarm('L', FL, 'soft')
    f = uni(lambda P: tor((0, .002, .238), .058, .0175, rot(10, 6, 0))(p.loc(P)), (lambda P: tor((0, -.002, .222), .070, .0165, rot(16, -8, 0))(p.loc(P)), .008), (lambda P: rbox((.040, -.083, .165), (.0215, .0085, .046), .008, rot(8, 10, -12))(p.loc(P)), .010)); g = lambda P: (f(P) + .0022 * noise(P * A(30, 30, 46))) * .85; mesh('scarf', g, p.at(-.11, -.12, .10), p.at(.11, .11, .28), .0026, M_cloth('scarf', '#8a63a8', bump=('knit', 260, .7, .0018)), soft=.002); return p
def sam_seated():
    p = Person(lean=0, tilt=0); H = Head(p.head_o, rot(3, 4, -20), mouth='open', mw=.036, mh=.030, mz=-.058, eye='#3f6f94', hair='#b98238', paint=scalp('#9a6c2c'), gaze=(-.14, -.04)); hair_boy(H, 'samhair', '#efc879', '#b48040', seed=11, sweep=-.75, part=-.030, vol=.030, wild=.16, fringe=.074)
    M = slice_at(A(.072, -.150, .264), (.86, .46, -.50), (.30, -1, .18), bite=1.0, seed=5, k=1.16, held=1); w, F = hold_slice(M, 'L', 1.16, turn=-26); p.arm('L', w, (1, .3, -.6)); p.arm('R', (-.075, -.185, .100), (-1, .1, -.2)); FR = frame((.93, -.34, -.08), (.05, -.10, -1), 'R')
    p.top('samtop', '#d08a58', sleeve=.62, folds=.0026); p.collar('#f1e4d0'); p.skinarm('L', F, HOLD); p.skinarm('R', FR, 'soft'); return p
