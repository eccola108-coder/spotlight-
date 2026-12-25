"""The snowmen Bob and Tim (task 8, "Bob is taller than Tim"). python snowmen.py <out.npz> -> bob, tim. Axes as in kids.py, feet at y 0.
Every part is rigid and has a bone of its own, everything stands at its place; the page hides what does not belong together:
0 bottom ball, 1 middle ball with 3 buttons, 2 head with cheeks, 3 carrot, 4 hat, 5 scarf, 6 7 arms with mittens (6 left as we see it), 8 (bob) one more ball for a taller Bob,
9 smile, 10 sad line, 11 (bob) laughing mouth with a tongue, 12 eyes, 13 brows, 14 (bob) funny glasses with a nose and a moustache and a tall striped hat.
Colours (SLOT): skin = snow (second colour: cheeks and the pink nose), hat (second: pattern), cuff = brim, pompoms and lining, scarf (second: stripes and fringe), extra = carrot, legs = coal,
boots = twigs, mitt (second: cuff), hair = moustache, gold = glasses and the brim of the funny hat, coat (second: stripes) = funny hat, trim = tongue, dark in the mouth, white = glint in the eyes."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
SRC = open(f'{HERE}/kids.py').read(); exec(compile(SRC.split('# ---------- the boy ----------')[0], 'kids.py', 'exec'))                     # only its tools
CB, CM, CH = (0, .270, 0), (0, .700, 0), (0, 1.040, 0)                                                                                     # middles of the balls
RB, RM, RH = (.340, .315, .340), (.250, .236, .250), (.242, .222, .234)
EYE, NOSE, LIP = 1.058, 1.004, .958; SHO = V(.212, .772, .030); RISE = .400                                                                  # RISE: how far everything above goes up for the extra ball
lump = lambda p, k, s: .5*(np.sin(p[..., 0]*k+s+1.1*np.sin(p[..., 1]*k*.8+s*2))*np.cos(p[..., 2]*k*.9-s)+.6*np.sin(p[..., 1]*k*1.7+p[..., 0]*k*.6+s*3))
def snow(c, r, s, a=.010): return lambda p: ell(p, c, r)+a*lump(p-V(*c), 13, s)+.35*a*lump(p-V(*c), 38, s+1)
def geodesic(n):
    """round net of even triangles, n = parts of an edge"""
    g = (1+5**.5)/2; P = np.array([(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)])
    v, f, k = [], [], 0
    for a, b, c in ((0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)):
        o = {}
        for i in range(n+1):
            for j in range(n+1-i): o[i, j] = k; k += 1; v.append((P[a]*(n-i-j)+P[b]*i+P[c]*j)/n)
        for i in range(n):
            for j in range(n-i): f.append((o[i, j], o[i+1, j], o[i, j+1])); i+j < n-1 and f.append((o[i+1, j], o[i+1, j+1], o[i, j+1]))
    v = np.array(v); v /= np.linalg.norm(v, axis=1, keepdims=True); _, i, q = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); return v[i], q.ravel()[np.array(f)]
def star(fn, c, n):
    """surface of a shape that can be seen whole from its middle c"""
    d, f = geodesic(n); lo = np.zeros(len(d)); hi = lo+.6
    for _ in range(24): t = (lo+hi)/2; m = fn(V(*c)+d*t[:, None]) < 0; lo = np.where(m, t, lo); hi = np.where(m, hi, t)
    v = V(*c)+d*lo[:, None]; e = .004; g = np.stack([fn(v+o*e)-fn(v-o*e) for o in np.eye(3)], -1); return v, g/np.linalg.norm(g, axis=1, keepdims=True), f
def out(fn, x, y, o=0.0):
    """point in front of a shape at x, y, o before its skin"""
    lo, hi = 0., .6
    for _ in range(26): t = (lo+hi)/2; lo, hi = (t, hi) if fn(np.array([[x, y, t]]))[0] < 0 else (lo, t)
    return V(x, y, lo+o)
def solid(M): v, n, f, _, uv = M.all(); return v, n, f, uv
def tilted(v, a, c, side=0.0):
    q = turn(v, a, c)-c; s, k = np.sin(side), np.cos(side); return np.stack([q[..., 0]*k-q[..., 1]*s, q[..., 0]*s+q[..., 1]*k, q[..., 2]], -1)+c
def outward(v, n, f, c):
    """normals and triangles look away from the points c"""
    n = n*np.where(((v-c)*n).sum(1, keepdims=True) < 0, -1, 1) if (((v-c)*n).sum(1) < 0).mean() > .5 else n; k = np.cross(v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]]); fl = (k*n[f[:, 0]]).sum(1) < 0; f = f.copy(); f[fl] = f[fl][:, ::-1]; return n, f

def snowman(name, seed, bob):
    bottom = lambda p: smax(snow(CB, RB, seed)(p), .003-p[..., 1], .035); middle = snow(CM, RM, seed+1.3); head_ = snow(CH, RH, seed+2.1, .0055); one = lambda v: np.ones(len(v))
    hatty = lambda p: ell(p, (0, 1.215, -.03), (.245, .10, .24)); K = Kid(lambda p: np.minimum.reduce([bottom(p), middle(p), head_(p), p[..., 1]]))
    # ---------- balls ----------
    v, n, f = star(bottom, CB, 9); K.add(v, n, f, 'skin', SNOW, rigid(v, 0)); v, n, f = star(middle, CM, 8); K.add(v, n, f, 'skin', SNOW, rigid(v, 1))
    v, n, f = star(head_, CH, 10); x = np.abs(v[:, 0]); m = np.exp(-(((x-.142)/.036)**2+((v[:, 1]-(LIP+.027))/.028)**2)**1.2)*(v[:, 2] > .05); m[m < .015] = 0
    full = K.scene; K.scene = lambda p: np.minimum.reduce([middle(p), head_(p), hatty(p)]); K.add(v, n, f, 'skin', np.where(m > 0, SKIN, SNOW), rigid(v, 2), mix=m); K.scene = full                        # only the cheeks are soft like skin
    def buttons(fn, c, k, ys):
        for y in ys:
            q = out(fn, 0, c[1]+y); g = project(q[None], fn)[1][0]; M = Mesh(); M.ball((0, 0, 0), (.024, .023, .013), (1, 1, 1), 6); v, n, f, uv = solid(M); a = np.arcsin(g[1]); R = np.array([[1, 0, 0], [0, np.cos(a), np.sin(a)], [0, -np.sin(a), np.cos(a)]]); K.add(v@R.T+q+g*.004, n@R.T, f, 'legs', LEATHER, rigid(v, k), a=one(v))
    buttons(middle, CM, 1, (.078, -.004, -.086))
    # ---------- face ----------
    K.scene = air = lambda p: 9*np.ones(p.shape[:-1])
    face = lambda x, y, o=0.0: out(head_, x, y, o); c = face(0, NOSE)-V(0, 0, .02)
    K.tube(curve([c, c+V(.001, .002, .06), c+V(.0, -.001, .125), c+V(.004, .006, .185)], 12), .031, 'extra', FELT, on(3), 11, rad=lambda t: (1-.80*t**1.15)*(1+.055*np.sin(t*34)), shade=1.0)
    for s in (-1, 1):
        e = face(s*.080, EYE); M = Mesh(); M.ball(e+V(0, 0, .002), (.0350, .0415, .0200), (1, 1, 1), 8); v, n, f, uv = solid(M); K.add(v, n, f, 'legs', LEATHER, rigid(v, 12), a=one(v))
        for dx, dy, r in ((-.0115, .0155, .0098), (.0125, -.0150, .0050)):
            z = .002+.0200*np.sqrt(1-(dx/.035)**2-(dy/.0415)**2); M = Mesh(); M.ball(e+V(dx, dy, z-.0005), (r, r*1.1, .0035), (1, 1, 1), 4); v, n, f, uv = solid(M); K.add(v, n*0+V(-.25, .45, .857), f, 'white', LEATHER, rigid(v, 12), a=one(v), shade=1.25)
        P = [face(s*x, y, .006) for x, y in ((.044, 1.117), (.066, 1.1255), (.090, 1.1255), (.116, 1.112))]; K.tube(curve(P, 9), .0088, 'boots', HAIR, on(13), 5, rad=lambda t: .62+.5*np.sin(np.pi*t)**.7+.10*np.sin(t*17))
    def line(pts, r, k, ends=.55, n=16): P = curve(pts, n) if n else pts; K.tube(P, r, 'legs', FELT, on(k), 6, rad=lambda t: (ends+(1-ends)*np.sin(np.pi*t)**.55)*(1+.05*np.sin(t*29)))
    line([face(x, LIP-.012+.036*(abs(x)/.086)**2.0, .004) for x in np.linspace(-.086, .086, 9)], .0128, 9)
    for s in (-1, 1): line([face(s*(.086+dx), LIP+.024+dy, .004) for dx, dy in ((-.013, .009), (0, .002), (.011, -.008))], .0100, 9, .8, 0)                                                             # small corners of the smile
    line([face(x, LIP+.004-.013*(abs(x)/.066)**2.0, .004) for x in np.linspace(-.066, .066, 9)], .0125, 10)
    if bob:
        top = lambda u: LIP+.010+.016*u*u; low = lambda u: top(u)-.082*(1-np.abs(u)**2.3)**.62; W = .092; U = np.linspace(-1, 1, 13); J = np.linspace(0, 1, 5)
        P = np.array([[face(W*u, top(u)+(low(u)-top(u))*j, .0065) for u in U] for j in J]); m = len(U); f = np.array([t for j in range(len(J)-1) for i in range(m-1) for t in ((j*m+i, (j+1)*m+i, (j+1)*m+i+1), (j*m+i, (j+1)*m+i+1, j*m+i+1))]); v = P.reshape(-1, 3)
        K.add(v, project(v, head_)[1], f, 'trim', FELT, rigid(v, 11), a=one(v), shade=(.20+.10*J).repeat(m))                                               # dark inside
        a = np.linspace(-1, 1, 15); a = np.sign(a)*(1-(1-np.abs(a))**1.5); rim = [face(W*u, top(u), .0065) for u in a]+[face(W*u, low(u), .0065) for u in a[::-1][1:-1]]; M = Mesh(); M.tube(rim, .0098, (1, 1, 1), 6, closed=True, up=V(0, 0, 1)); v, n, f, uv = solid(M); K.add(v, n, f, 'legs', FELT, rigid(v, 11), a=one(v))
        q = face(0, LIP-.051); tg = lambda p: smax(su_(ell(p, q+V(-.026, .004, .004), (.036, .031, .021)), ell(p, q+V(.026, .004, .004), (.036, .031, .021)), .012), -ell(p, q+V(0, .012, .030), (.0035, .030, .010)), .006); K.sdf(tg, q-V(.08, .05, .04), q+V(.08, .05, .05), .0088, 'trim', SKIN, on(11))
    # ---------- scarf ----------
    sd = 1 if bob else -1; ch = on(5); a = np.linspace(0, 2*np.pi, 32, endpoint=False); K.scene = lambda p: np.minimum(middle(p), head_(p))
    for y, r0, r in ((.838, .196, .039), (.867, .180, .031)): K.tube(np.stack([r0*np.sin(a), y+.008*np.sin(a*3+y*90)-.010*np.cos(a), r0*np.cos(a)], -1), r, 'scarf', KNIT, ch, 8, closed=True)
    M = Mesh(); M.ball((sd*.098, .824, .180), (.046, .045, .036), (1, 1, 1), 6); v, n, f, uv = solid(M); K.add(v, n, f, 'scarf', KNIT, rigid(v, 5), uv*.045)
    for end, w, xs in ((.545, .050, (.100, .128, .146, .158)), (.625, .046, (.088, .086, .080, .074))):
        ys = np.linspace(.815, end, 4); P = [V(sd*x, y, max(out(middle, x, y)[2], .10)+o) for x, y, o in zip(xs, ys, (.030, .024, .019, .020))]; P[-1][2] = max(P[-1][2], P[-2][2]-.012); C = curve(P, 15); M = Mesh(); M.tube(C, w, (1, 1, 1), 8, flat=.27, up=V(0, 0, 1)); v, n, f, uv = solid(M); y = (v[:, 1]-ys[-1])/(ys[0]-ys[-1])
        K.add(v, n, f, 'scarf', KNIT, rigid(v, 5), uv, mix=np.maximum(np.clip(1.5-np.abs(y-.15)/.065, 0, 1), np.clip(1.5-np.abs(y-.40)/.065, 0, 1)), ln=.7*np.clip(1-y, 0, 1))
        for x in np.linspace(-.80, .80, 6): e = V(*P[-1]); K.tube([e+V(x*w, .004, 0), e+V(x*w*1.05, -.019, .003), e+V(x*w*1.10, -.040, .001)], .0080, 'scarf', FELT, ch, 4, mix=1.0, ln=.7)
    # ---------- arms ----------
    K.scene = middle
    for s, k in ((-1, 6), (1, 7)):
        up = .035 if (s > 0) == bob else 0; S = V(s, 1, 1); w = V(.448, .868+up, .085); el_ = V(.345, .800, .060); d = V(.42, .86, .10); d /= np.linalg.norm(d); P = curve([V(.155, .762, .022)*S, V(.260, .780, .042)*S, el_*S, (w+d*.02)*S], 9); K.tube(P, .0175, 'boots', HAIR, on(k), 6, rad=lambda t: (1-.30*t)*(1+.05*np.sin(t*23)))
        K.tube([el_*S, (el_+V(.040, -.012, .016))*S, (el_+V(.075, -.006, .030))*S], .0105, 'boots', HAIR, on(k), 5, rad=lambda t: 1-.45*t); K.tube([(el_+V(.030, .020, .008))*S, (el_+V(.022, .062, .0))*S], .0085, 'boots', HAIR, on(k), 5, rad=lambda t: 1-.4*t)
        b = np.cross(V(0, 0, 1), d); b /= np.linalg.norm(b); z = np.cross(d, b); xyz = lambda p: np.stack([(p*S-w)@d, (p*S-w)@b, (p*S-w)@z], -1)
        def mitten(p): q = xyz(p); return blend([ell(q, (.074, 0, 0), (.066, .049, .036)), cap(q, (.0, 0, 0), (.04, 0, 0), .035, .040), cap(q, (.030, .030, .004), (.066, .066, .010), .021, .018)], .016)
        c = (w+d*.06)*S; K.sdf(mitten, c-.12, c+.12, .0118, 'mitt', FELT, on(k)); K.tube(around((w+d*.002)*S, d*S, .035, 14), .0165, 'mitt', KNIT, on(k), 6, closed=True, flat=1.35, mix=1.0)
    # ---------- hats ----------
    K.scene = head_; h4 = on(4); fluff = lambda c, r: (lambda p: np.linalg.norm(p-c, axis=-1)-r-.0065*np.sin((p[..., 0]-c[0])*150)*np.sin((p[..., 1]-c[1])*150+1)*np.sin((p[..., 2]-c[2])*150+2)-.003*lump(p-c, 60, 1))
    def pom(c, r, slot, k): K.scene = air; v, n, f = star(fluff(c, r), c, 6 if r > .03 else 3); K.add(v, n, f, slot, FELT, rigid(v, k), a=.72+.28*ss(-r, r*.4, v[:, 1]-c[1])); K.scene = head_
    if bob:
        C0 = V(0, 1.150, -.006); tl, sl = np.radians(-10), np.radians(-5); hp = lambda v: tilted(v, tl, C0, sl); hn_ = lambda n: tilted(n, tl, V(0, 0, 0), sl)
        def dome(t): a_ = t*np.pi/2; k = np.cos(a_)**.78 if t < 1 else 0; return .240*k, .234*k, 1.150+.182*np.sin(a_)
        v, n, f, uv, t = revolve((dome, 11), 52, lambda A, t: .0036*np.abs(np.cos(A*13))**.7*(1-t)**.4-.002); K.add(hp(v), hn_(n), f, 'hat', ZIG, rigid(v, 4), uv*V(1, 1.02))
        def brim(t): a_ = 2*np.pi*t; return .241+.0215*np.cos(a_), .235+.0215*np.cos(a_), 1.158+.040*np.sin(a_)
        v, n, f, uv, t = revolve((brim, 11), 56, lambda A, t: .0040*np.cos(A*14)*max(0, np.cos(2*np.pi*t)+.3)); r = np.hypot(v[:, 0], v[:, 2])[:, None]; n, f = outward(v, n, f, np.hstack([v[:, :1]/r*.238, 0*r+1.158, v[:, 2:]/r*.238])); K.add(hp(v), hn_(n), f, 'cuff', KNIT, rigid(v, 4), uv); pom(hp(V(0, 1.352, -.006)[None])[0], .049, 'cuff', 4)
    else:                                                                                                                                      # warm hat with ear flaps
        C0 = V(0, 1.150, -.006); tl, sl = np.radians(-7), np.radians(4); hp = lambda v: tilted(v, tl, C0, sl); hn_ = lambda n: tilted(n, tl, V(0, 0, 0), sl); back = lambda p: tilted(tilted(p, 0, C0, -sl), -tl, C0)
        def crown(p): q = back(p); a_ = np.arctan2(q[..., 0], q[..., 2]); d = ell(q, (0, 1.165, -.004), (.252, .212, .246)); return smax(d+.0050*np.exp(-(np.sin(a_*3)/.10)**2)*ss(1.16, 1.20, q[..., 1]), 1.150-q[..., 1], .012)
        def flap(p): q = back(p); m = sym(q); d = blend([ell(m, (.240, 1.088, -.014), (.028, .084, .088)), ell(m, (.240, 1.005, .000), (.022, .062, .052))], .04); return d
        def fleece(t):                                                                                                                   # turned up in front, runs round the back
            b = 2*np.pi*t; return .259+.0235*np.cos(b), .253+.0235*np.cos(b), np.sin(b)
        v, n, f, uv, t = revolve((fleece, 11), 58, lambda A, t: .0030*np.sin(A*17+np.sin(A*5)*2+2*np.sin(2*np.pi*t))*max(0, np.cos(2*np.pi*t)+.4)); A = np.arctan2(v[:, 0], v[:, 2]); g = ss(.75, 1.5, np.abs(A)); e = v[:, 1].copy(); v[:, 1] = 1.172-.014*g+(.046-.018*g)*e+.0025*np.sin(A*13+1)*np.sin(A*7)
        r = np.hypot(v[:, 0], v[:, 2])[:, None]; q = np.stack([v[:, 0]/r[:, 0]*.256, 1.172-.014*g, v[:, 2]/r[:, 0]*.256], 1); w = v-q; h = np.hstack([w[:, :1]/.0235**2, (e/.040)[:, None], w[:, 2:]/.0235**2]); n = h/np.linalg.norm(h, axis=1, keepdims=True); n, f = outward(v, n, f, q); K.add(hp(v), hn_(n), f, 'cuff', FELT, rigid(v, 4))
        lin_ = lambda p: (lambda m: su_(ell(m, (.230, 1.082, .010), (.028, .088, .098)), ell(m, (.228, .996, .012), (.024, .068, .060)), .04)+.0022*lump(p, 95, 4))(sym(back(p)))
        K.sdf(crown, (-.29, 1.08, -.29), (.29, 1.42, .29), .0240, 'hat', FELT, h4); K.sdf(flap, (-.30, .90, -.15), (.30, 1.25, .15), .0195, 'hat', FELT, h4); K.sdf(lin_, (-.30, .89, -.16), (.30, 1.25, .17), .0195, 'cuff', FELT, h4)
        K.ball(hp(V(0, 1.378, -.004)[None])[0], (.026, .015, .026), 'hat', FELT, h4, 6, mix=1.0)
        for s in (-1, 1): e = hp(V(s*.238, .950, .004)[None])[0]; K.tube(curve([e, e+V(s*.012, -.040, .010), e+V(s*.008, -.085, .020)], 8), .0075, 'hat', FELT, h4, 6, mix=1.0, ln=.0); pom(e+V(s*.008, -.098, .022), .0215, 'cuff', 4)
    # ---------- only Bob: one more ball, the funny things ----------
    if bob:
        extra = snow(CM, RM, seed+4.4); K.scene = lambda p: np.minimum(bottom(p), snow(V(*CM)+V(0, RISE, 0), RM, seed+1.3)(p)); v, n, f = star(extra, CM, 7); K.add(v, n, f, 'skin', SNOW, rigid(v, 8)); buttons(extra, CM, 8, (.010,)); K.scene = air; g_ = on(14)
        for s in (-1, 1): a = np.linspace(0, 2*np.pi, 30, endpoint=False); K.tube(np.stack([s*.080+s*.003+.0600*np.sin(a), EYE+.0600*np.cos(a), .226-.35*np.maximum(0, s*(.0600*np.sin(a)))*1.0], -1), .0112, 'gold', LEATHER, g_, 6, closed=True, up=V(0, 0, 1)); K.tube(curve([(s*.140, EYE+.012, .214), (s*.190, EYE+.016, .165), (s*.236, EYE+.020, .06)], 8), .0085, 'gold', LEATHER, g_, 5)
        K.tube(curve([(-.030, EYE+.012, .229), (0, EYE+.024, .240), (.030, EYE+.012, .229)], 8), .0100, 'gold', LEATHER, g_, 6)
        q = V(0, NOSE+.004, .262); K.sdf(lambda p: su_(ell(p, q, (.050, .046, .050)), ell(p, q+V(0, .035, -.025), (.026, .040, .030)), .02), q-.075, q+V(.075, .10, .075), .0130, 'skin', SKIN, g_, mix=lambda v, n: np.ones(len(v)))
        for s in (-1, 1): P = curve([(s*.004, .974, .252), (s*.045, .960, .262), (s*.094, .958, .246), (s*.134, .982, .218), (s*.138, 1.012, .208), (s*.114, 1.018, .216), (s*.110, 1.000, .222)], 24); K.tube(P, .0225, 'hair', HAIR, g_, 7, rad=lambda t: .62+.55*np.sin(np.pi*min(1, t*1.45))**1.0-.50*ss(.5, 1, t))
        H = curve([(0, 1.140, -.012), (-.002, 1.250, -.020), (.006, 1.380, -.030), (.030, 1.500, -.034), (.085, 1.590, -.030), (.160, 1.615, -.018), (.225, 1.570, -.006)], 26); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=1))]); L /= L[-1]; R = lambda t: .236*(1-t)**.92+.022
        M = Mesh(); m = 26; M.tube(H, 1.0, (1, 1, 1), m, up=V(0, 0, 1), rad=R); v, n, f, uv = solid(M); t = np.concatenate([np.repeat(L, m), [0, 1]]); K.scene = head_; K.add(v, n, f, 'coat', FELT, rigid(v, 14), mix=.5+.9*np.sin(t*2*np.pi*4.5+.4))
        K.tube(np.stack([.236*np.sin(a), 1.150+.030*np.cos(a), -.008+.232*np.cos(a)], -1), .034, 'gold', FELT, g_, 8, closed=True); pom(H[-1]+V(.012, -.028, 0), .050, 'cuff', 14)
    K.done(name); p = parts[name]; p['uv'][~np.isin(p['kind'], (KNIT, ZIG, BANDS))] = 0; print(name, 'triangles per part', np.bincount(p['si'][p['f'][:, 0], 0], minlength=15).tolist(), 'size', p['v'].min(0).round(3), p['v'].max(0).round(3), 'hat', p['v'][p['si'][:, 0] == 4].max(0).round(3))
snowman('bob', 1.0, True); snowman('tim', 6.2, False)
np.savez(sys.argv[1], **{f'{k}_{a}': b for k, p in parts.items() for a, b in p.items()}); print('saved')
