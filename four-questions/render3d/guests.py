"""The guests of the party.  Everybody stands on z = 0 and looks to -y; .368 = height of the hips when standing."""
import sys
from cast import *
HIP = .368; ANK = .066
def stand(p, dx=.050, r=None, l=None, yr=-10, yl=10): return {'R': r or (A(-dx, 0, ANK), (yr, 0)), 'L': l or (A(dx, 0, ANK), (yl, 0))}
def fistframe(axis, d, side): t = norm(A(*axis)); d = A(*d); d = norm(d - t * (d @ t)); n = np.cross(t, d) * (1 if side == 'R' else -1); return np.stack([d, t, n], 1)
def held(c, F, size=1.16): return A(*c) - F @ (A(.052, 0, .021) * size)                      # wrist for a stick through the fist at c
def coil(name, P, r, turns, w, col, n=700, r1=None):
    """a paper streamer: a ribbon wound round a path"""
    q = spline(P, 40); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); t = np.linspace(0, 1, n); c = np.stack([np.interp(t * s[-1], s, q[:, i]) for i in range(3)], -1); T = norm(np.gradient(c, axis=0)); e1 = norm(np.cross(T, A(.12, .9, .3))); e2 = np.cross(T, e1); a = t * turns * 2 * PI; R = (r + ((r1 or r) - r) * t)[:, None] * ss(0, .03, t)[:, None]; v = c + (e1 * np.cos(a)[:, None] + e2 * np.sin(a)[:, None]) * R; V = np.concatenate([v - T * w / 2, v + T * w / 2]); i = np.arange(n - 1); m = mat('paper' + col, col, rough=.55, sheen=.1); o = raw(name, V, np.stack([i, i + 1, i + n + 1, i + n], -1), m); k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = .0009; return o
def balloon(c, r, col, string=None, tilt=0):
    m = mat('balloon' + col, col, rough=.16, coat=.6, sss=.15, scale=.03); pr = []
    for t in np.linspace(0, PI, 60): z = np.cos(t); pr.append((r * np.sin(t) * (1 - .10 * (1 - z) * .5 - .12 * max(0, -z) ** 2), r * z * (1.12 if z > 0 else 1.32)))
    pr += [(r * .05, -r * 1.36), (r * .10, -r * 1.42), (0, -r * 1.41)]; o = lathe('balloon', pr[::-1], m, 72); o.location = c; o.rotation_euler = (0, tilt, 0)
    if string is not None: P = np.array([A(*c) - A(0, 0, r * 1.36), *string], float); mesh('string', tube(P, .0016, 10), P.min(0) - .02, P.max(0) + .02, .0022, mat('string', '#f7efe2', rough=.8))
    return o
def hair_curly(H, name, col, dark, length=.055, lift=.030, curl=.0105, seed=3, mask=None, guides=330, kids=46, curlf=2.2, rad=.0007):
    g = np.random.default_rng(seed + 50); w = lambda p: norm(p - A(0, .02, .0)) + .55 * norm(np.stack([noise(p * 26 + 3), noise(p * 26 + 9), noise(p * 26 + 15)], -1)) + A(0, 0, -.25)
    groom(H, 'hair', hairmat(name, col, dark, .5), mask or hairline, lambda p, t: norm(w(p)), lambda p: length, lambda p: lift, guides=guides, kids=kids, spread=.010, steps=22, curl=curl, curlf=curlf, clump=.80, seed=seed, wild=.35, rad=rad)
def hair_long(H, p, name, col, dark, end=-.25, part=.0, fringe=False, seed=4, guides=420, kids=80, wave=0., vol=.017):
    b = p.torso(.012); body = lambda q: b(H.world(q)); front = lambda q: (np.abs(q[..., 0]) < .078) & (q[..., 1] < -.035) & (q[..., 2] > .06)
    line = lambda q: (q[:, 2] > .100 - .34 * np.clip(q[:, 1] + .075, 0, .3)) | ((q[:, 1] > .015) & (q[:, 2] > -.10)); mask = lambda q: line(q) & ~((np.abs(q[:, 0]) > .108) & (q[:, 1] < .012) & (q[:, 2] < .03))
    def flow(q, t):
        x, y, z = q.T; sd = np.where(x > part, 1., -1.); top = ss(.02, .13, z)[:, None]; side = np.stack([sd * 1.0, np.where(y < 0, .42, .10), -.35 + 0 * x], -1); dn = np.stack([np.where(np.abs(x) < .12, sd * .25 * (z > -.12), 0), .10 * (z > -.1) * (y > -.05), -1 + 0 * x], -1); F = norm(top * norm(side) + (1 - top) * norm(dn))
        if fringe: f = front(q0[0])[:, None]; F = np.where(f, norm(np.stack([x * 1.6, -.35 + 0 * x, -1 + 0 * x], -1)), F)
        if wave: F = F + wave * np.stack([np.sin(z * 34 + 2 * sd), np.cos(z * 34) * .5, 0 * x], -1) * ss(.02, -.08, z)[:, None]
        return F
    q0 = [None]; old = flow
    def flow2(q, t):
        if t == 0: q0[0] = q.copy()
        return old(q, t)
    ln = lambda q: float(max(.03, q[2] - .056)) * 1.12 if fringe and front(q) else float(q[2] - end) * 1.04 + .05
    groom(H, 'hair', hairmat(name, col, dark, .34), mask, flow2, ln, lambda q: vol, guides=guides, kids=kids, spread=.013, steps=26, free=.02, grav=.4, clump=.80, seed=seed, wild=.07, body=body, tip=.3)
def liz():
    p = Person(hips=(0, 0, HIP), lean=0, tilt=3); H = Head(p.head_o, rot(-7, 5, 16), mouth='big', mw=.037, mh=.033, eye='#5a7f4c', hair='#5b3522', lash=True, paint=scalp('#3c2115', lambda q: (q[:, 2] > .098 - .34 * np.clip(q[:, 1] + .075, 0, .3))), gaze=(.10, .10)); hair_long(H, p, 'lizhair', '#8a5233', '#3f2114', end=-.21, part=-.02, wave=.10)
    H.put('band', uni(lambda P: tor((0, .012, .030), .1760, .0085, rot(55, 0, 0), 2.0)(P * A(1.05, 1, 1)) * .94, ('-', lambda P: P[:, 2] - .02, .004)), [(-.20, -.14, -.02), (.20, .14, .23)], .0024, M_cloth('band', '#6fa56a'))
    p.arm('L', (.262, -.090, .735), (1, .2, -.3)); p.arm('R', (-.235, -.075, .560), (-.4, .4, -1)); p.top('lizt', '#f6efe6', sleeve=.42, neck=.046, folds=.002); FL = frame((.10, -.15, 1), (-.30, -1, .0), 'L'); FR = frame((-.75, -.45, .35), (.1, -.6, -.8), 'R'); p.skinarm('L', FL, 'open'); p.skinarm('R', FR, 'open')
    mesh('dress', uni(p.torso(.0115), ('&', lambda P: .035 - p.loc(P)[:, 2], .004), ('-', cap(p.at(0, -.03, .262), p.at(0, -.09, .215), .058, .050), .006), *[('-', cap(p.at(x * .112, 0, .24), p.at(x * .135, 0, .16), .044, .036), .006) for x in (-1, 1)]), p.at(-.13, -.12, 0), p.at(.13, .12, .29), .0028, M_cloth('dress', '#cf7f9b'), soft=.002)
    p.belt('#4a3b4e', .036, r=.103); p.skirt('#8fb35e', .040, -.085, .096, .165, n=14, amp=.007); p.legs('#7e62a3', stand(p, .046), r=(.044, .036, .031), hem=1.0, folds=0, m=mat('tights', '#7e62a3', rough=.7, sheen=.4)); p.shoes('#f3ede4', lace='#cf7f9b')
    return p
def steve():
    p = Person(hips=(0, 0, HIP), tilt=-4); H = Head(p.head_o, rot(-7, -5, -16), mouth='big', mw=.037, mh=.032, eye='#4c7f86', hair='#b07a34', paint=scalp('#a87434'), gaze=(-.10, .10)); hair_curly(H, 'stevehair', '#efc06a', '#a56f2e')
    p.arm('R', (-.262, -.090, .735), (-1, .2, -.3)); p.arm('L', (.235, -.080, .545), (.4, .4, -1)); p.top('stevet', '#c4524a', sleeve=.62); p.collar('#c4524a'); p.skinarm('R', frame((-.10, -.15, 1), (.30, -1, 0), 'R'), 'open'); p.skinarm('L', frame((.75, -.45, .30), (-.1, -.6, -.8), 'L'), 'open')
    p.legs('#5b7ba6', stand(p, .048, l=(A(.062, -.030, ANK), (14, 0)))); p.shoes('#e3b341'); return p
def sam_drink():
    p = Person(hips=(0, 0, HIP)); H = Head(p.head_o, rot(5, -3, -18), mouth='o', mz=-.062, eye='#3f6f94', hair='#b98238', paint=scalp('#9a6c2c'), gaze=(-.06, -.12)); hair_boy(H, 'samhair', '#efc879', '#b48040', seed=11, sweep=-.75, part=-.030, vol=.030, wild=.16, fringe=.074)
    k = 1.04; b0 = set(bpy.data.objects); e = lemonade(k, level=.090); m = H.world((H.oc + A(0, -.006, 0))[None])[0]; a = np.radians(28); c, s = np.cos(a), np.sin(a); t = A(.046, -.010, .160) * k; g = m - A(c * t[0] - s * t[1], s * t[0] + c * t[1], t[2]) ; e.location = g; e.rotation_euler = (0, 0, a)
    F = frame((.38, -.92, .05), (.90, .40, .0), 'R'); w = g + A(0, 0, .034 * k) - F[:, 2] * .050 - F[:, 0] * .052; p.arm('R', w, (-1, .3, -.7)); p.arm('L', (.150, -.035, .375), (1, .5, .1)); p.top('samdark', '#4f5d73', sleeve=.62); p.collar('#4f5d73'); p.skinarm('R', F, dict(curl=[(30, 46, 34), (32, 48, 34), (34, 50, 36), (36, 52, 38)], spread=3, thumb=((.60, .52, .60), (.62, -.10, .78)), tl=1.15)); p.skinarm('L', frame((.12, -.12, -1), (-1, -.2, 0), 'L'), 'soft')
    shades = lambda P: smin(np.minimum(ell((-.046, 0, 0), (.036, .0075, .028))(P), ell((.046, 0, 0), (.036, .0075, .028))(P)), cap((-.02, -.002, .008), (.02, -.002, .008), .0045)(P), .006); Q = rot(-58, 0, 0); H.put('shades', local(shades, (0, -.098, .165), Q), [(-.10, -.15, .10), (.10, -.03, .23)], .0018, mat('shades', '#2f2d3a', rough=.12, coat=.8)); 
    p.legs('#b79b74', stand(p, .050)); p.shoes('#5f7f8f'); return p
def clownface(P, c, h):
    q = h.pat(P); front = P[:, 1] < -.045; wh = lin('#fff6ec'); o = ss(.0275, .0235, q) * front * (q > .0015); c = mix(c, wh, .96 * o); c = mix(c, lin('#c8473f'), ss(.0088, .0068, q) * front * (q > .0010))
    for e, r, Q in h.E: k = ell(e, r, Q)(P); c = mix(c, wh, .92 * ss(.013, .0095, k) * (k > .0006) * front)
    return mix(c, lin('#e58a86'), .85 * ss(.0215, .0185, np.hypot(np.hypot(np.abs(P[:, 0]) - .092, P[:, 2] + .040), (P[:, 1] + .06) * .5)) * front)
def nose(H, r=.0215): v, t, n, _ = ball((0, -.146, -.024), (r, r, r)); H.place(raw('nose', v, t, mat('nose', '#cf3b36', rough=.16, coat=.8), None, n))
def check(c1, c2, c3, s=.030):
    a, b, d = lin(c1), lin(c2), lin(c3)
    def f(q): u, v = (q[:, 0] / s) % 1, (q[:, 2] / s) % 1; h = lambda x: ss(.47, .50, x) * ss(1.0, .97, x); k = h(u) + h(v); return mix(mix(np.tile(a, (len(q), 1)), b, np.clip(k, 0, 1)), d, np.clip(k - 1, 0, 1))
    return f
def buttons(p, zs, col, r=.011, y=-.094): 
    for z, yy in zs: v, t, n, _ = ball(p.at(0, yy, z), (r, r * .5, r), p.B, (48, 24)); raw('button', v, t, mat('button' + col, col, rough=.3, coat=.5), None, n)
def ruff(p, col, z=.236, r=.070, n=16, w=.026, name='ruff'):
    def f(P): q = p.loc(P); x, y = q[:, 0], q[:, 1]; a = np.arctan2(y, x); R = np.hypot(x, y); t = np.clip((R - .035) / (r + w - .035), 0, 1.2); return smax(np.abs(q[:, 2] - z + .010 * t - .009 * t * np.cos(n * a)) - .0030, np.maximum(R - r - w, .030 - R), .003) * .6
    mesh(name, f, p.at(0, 0, z) - .12, p.at(0, 0, z) + .12, .0026, M_cloth('ruff' + col, col), soft=.0018)
def tophat(H, col, band, R=.112, h=.135, z=.088, brim=.052, tilt=(-7, 7), up=0):
    e = bpy.data.objects.new('hat', None); bpy.context.collection.objects.link(e); m = M_cloth('hat' + col, col, rough=.7); a = lathe('hat', [(R - .004, -.004), (R + brim * .6, -.004), (R + brim, .006), (R + brim + .002, .010), (R + brim - .002, .0125), (R + brim * .6, .003), (R + .004, .004), (R - .001, .012), (R - .006, h * .5), (R + .004, h - .010), (R + .002, h - .003), (R - .006, h), (0, h)], m, 128); b = lathe('hatband', [(R + .0025, .005), (R + .0035, .007), (R - .0005, .036), (R - .004, .037)], M_cloth('band' + band, band), 128); a.parent = b.parent = e; Q = H.R @ rot(tilt[0], tilt[1], 0); from mathutils import Matrix; o = H.world(A(0, .014, z)[None])[0]; e.matrix_world = Matrix([[*Q[i], o[i]] for i in range(3)] + [[0, 0, 0, 1]])
def clown1():
    p = Person(hips=(0, 0, HIP + .01), tilt=6); H = Head(p.head_o, rot(-3, -9, 12), mouth='big', mw=.038, mh=.032, mz=-.066, eye='#4a74a6', hair='#3f7a4e', paint=clownface, gaze=(.06, 0)); nose(H); side = lambda q: ((np.abs(q[:, 0]) > .070) | (q[:, 1] > .03)) & (q[:, 2] < .100) & (q[:, 2] > -.075) & (q[:, 1] > -.030)
    hair_curly(H, 'c1hair', '#6fae6e', '#2f6a42', length=.060, mask=side, guides=230, seed=8); tophat(H, '#4a68a0', '#e9e1d4'); ck = check('#f7e6e2', '#eaa9b2', '#d98595')
    p.arm('L', (.272, -.055, .705), (1, .2, -.3)); p.arm('R', (-.225, -.070, .500), (-.3, .5, -1)); p.top('c1', None, sleeve=1.93, paint=ck, g=.012, folds=.003, neck=.044); p.skinarm('L', frame((.25, -.1, 1), (-.2, -1, 0), 'L'), 'open', glove='#fbf6ee'); p.skinarm('R', frame((-1, -.25, .30), (0, -.55, -.85), 'R'), 'open', glove='#fbf6ee')
    ruff(p, '#fbf4ea'); buttons(p, [(.165, -.081), (.115, -.090), (.062, -.092)], '#5b7ba6'); p.legs(None, stand(p, r=(A(-.118, -.080, ANK + .095), (-28, -12)), l=(A(.040, 0, ANK), (12, 0))), r=(.056, .050, .046), hem=.90, paint=ck, g=.006, top=.045, poles={'R': (-.7, -1, .2)}); p.shoes('#c4473f', size=1.12, long=1.45); return p
def clown2():
    p = Person(hips=(0, 0, HIP - .012), tilt=-5); H = Head(p.head_o, rot(-4, 9, -10), mouth='big', mw=.040, mh=.035, mz=-.066, eye='#5d7a3c', hair='#a8501f', paint=clownface, gaze=(-.05, 0)); nose(H); hair_curly(H, 'c2hair', '#e5863f', '#a8481c', length=.082, lift=.055, curl=.0125, seed=9, guides=380, mask=lambda q: hairline(q) & ((q[:, 2] > .098) | (q[:, 1] > -.03)))
    tophat(H, '#4f8a5a', '#e3b341', R=.044, h=.066, z=.226, brim=.026, tilt=(-4, -16))
    p.arm('L', (.262, -.075, .715), (1, .2, -.3)); p.arm('R', (-.268, -.070, .700), (-1, .2, -.3)); p.top('c2', '#7da35a', sleeve=1.93, hem=-.075, flare=.020, g=.014); p.skinarm('L', frame((.30, -.1, 1), (-.2, -1, 0), 'L'), 'open', glove='#fbf6ee'); p.skinarm('R', frame((-.30, -.1, 1), (.2, -1, 0), 'R'), 'open', glove='#fbf6ee')
    buttons(p, [(.140, -.090), (.085, -.097), (.030, -.097)], '#e3b341', .012); bow = lambda P: uni(ell((-.030, 0, 0), (.027, .011, .020)), ell((.030, 0, 0), (.027, .011, .020)), (ell((0, -.004, 0), (.011, .012, .012)), .004))(P); mesh('bow', local(bow, p.at(0, -.092, .212), p.B), p.at(0, -.09, .212) - .08, p.at(0, -.09, .212) + .08, .0022, M_cloth('bow', '#8a63a8'))
    p.legs('#8a6248', stand(p, r=(A(-.075, -.012, ANK), (-24, 0)), l=(A(.135, -.075, ANK + .085), (30, -14))), r=(.056, .050, .046), hem=.90, g=.006, top=.045, poles={'L': (.7, -1, .2)}); p.shoes('#6b4a36', size=1.12, long=1.45, lace='#e3b341'); return p
def sue(ball_=True, up=.40):
    p = Person(hips=(0, 0, HIP), tilt=2); H = Head(p.head_o, rot(-4, 5, -10), mouth='big', mw=.029, mh=.036, mz=-.054, up=.006, eye='#4b2f20', hair='#241a1c', lash=True, paint=scalp('#1f1618', lambda q: (q[:, 2] > .098 - .34 * np.clip(q[:, 1] + .075, 0, .3))), gaze=(.0, .04)); hair_long(H, p, 'suehair', '#3b2c30', '#120d10', end=-.24, fringe=True, seed=6)
    m = H.world(A(0, -.150, -.080)[None])[0]; ax = norm(A(.50, .36, .80)); c = m - ax * .105; F = fistframe(ax, (.50, -.85, .1), 'R'); w = held(c, F); p.arm('R', w, (-1, .2, -.7)); hb = A(.215, -.070, .660); FL = fistframe((.05, 0, 1), (-.30, -.95, 0), 'L'); p.arm('L', held(hb, FL), (1, .3, -.7))
    p.top('suet', '#e3bb55', sleeve=.55, folds=.0022); p.skinarm('R', F, 'fist'); p.skinarm('L', FL, 'fist'); mesh('mic', uni(cap(c - ax * .050, c + ax * .062, .0085, .0105)), c - .10, c + .11, .0018, mat('mic', '#3a3a46', rough=.35, coat=.4)); mesh('mich', uni(sph(c + ax * .080, .0215), (tor(c + ax * .066, .0140, .0045, np.stack([norm(np.cross(ax, A(0, 1, 0))), np.cross(ax, norm(np.cross(ax, A(0, 1, 0)))), ax], 1)), .003)), c - .02, c + .13, .0016, mat('mich', '#b9bcc4', rough=.3, metal=.7, bump=('weave', 900, .6, .001)))
    fl = lambda P: (lambda q: np.minimum.reduce([ell((np.cos(a) * .0145, 0, np.sin(a) * .0145), (.0105, .004, .0105))(q) for a in np.arange(5) * 2 * PI / 5 + .3]))(P); o = p.at(.030, -.0765, .135); mesh('flower', local(fl, o, p.B @ rot(-6, 0, 14)), o - .04, o + .04, .0016, mat('flower', '#cf6a7c', rough=.7)); mesh('heart', sph(o + A(.001, -.003, 0), .0068), o - .02, o + .02, .0014, mat('fheart', '#fbf0d8', rough=.7))
    p.belt('#cf6f97', .030, r=.109); p.legs('#8fb2cc', stand(p, .047), r=(.049, .042, .037)); p.shoes('#cf6f97')
    if ball_: balloon(hb + A(.03, .02, up), .092, '#c8463f', [hb + A(.035, .01, up * .42), hb + A(0, 0, .02), hb - A(0, 0, .02), hb - A(-.012, 0, .10)])
    return p
def tony_clap():
    p = Person(hips=(0, 0, HIP), tilt=-3); H = Head(p.head_o, rot(-2, 6, 14), mouth='big', mw=.036, mh=.031, eye='#6b4524', hair='#7a3a20', paint=scalp('#4a2216'), gaze=(.10, .02)); hair_boy(H, 'tonyhair', '#b05c36', '#6a301a')
    c = A(.0, -.215, .535); FR = frame((.10, -.30, .95), (.96, -.20, -.10), 'R'); FL = frame((-.34, -.34, .87), (-.90, -.10, -.35), 'L'); p.arm('R', c + A(-.066, 0, -.055), (-1, .1, -.6)); p.arm('L', c + A(.082, .0, -.036), (1, .1, -.6)); p.top('tonytop', '#aab4d6', sleeve=1.92, cuff='#aab4d6', m=M_cloth('tonytop', '#aab4d6', bump=('knit', 210, .55, .0016))); fl = dict(HANDS['open'], spread=4); p.skinarm('R', FR, fl); p.skinarm('L', FL, fl); scarf(p)
    p.legs('#56607c', stand(p, .050)); p.shoes('#8a63a8'); return p
def mary():
    p = Person(hips=(0, .02, HIP - .008), lean=4); H = Head(p.head_o, rot(2, -5, 0), mouth='smile', mw=.030, mz=-.066, eye='#5a7f9c', hair='#a8762f', lash=True, paint=scalp('#9a6c2c', lambda q: (q[:, 2] > .098 - .34 * np.clip(q[:, 1] + .075, 0, .3)) & (np.abs(q[:, 0]) < .13)), gaze=(0, -.10)); hm = hairmat('maryhair', '#edc06c', '#a8742f'); B = A(.0, .060, .205)
    ln = lambda q: (q[:, 2] > .100 - .34 * np.clip(q[:, 1] + .075, 0, .3)) | ((q[:, 1] > .03) & (q[:, 2] > -.095)); mk = lambda q: ln(q) & ~((np.abs(q[:, 0]) > .108) & (q[:, 1] < .030) & (q[:, 2] < .03))
    groom(H, 'hair', hm, mk, lambda q, t: norm(B - q), lambda q: float(np.linalg.norm(q - B)) * 1.12, lambda q: .012, guides=420, kids=80, spread=.012, steps=16, clump=.6, wild=.03, seed=5, tip=.5)
    g = np.random.default_rng(3); n = 2600; ax = norm(g.normal(size=(n, 3)) * A(.5, .5, 1) + A(0, 0, .2)); e1 = norm(np.cross(ax, A(1, .2, .1))); e2 = np.cross(ax, e1); a = g.uniform(0, 2 * PI, (n, 1)) + np.linspace(0, 4.4, 18)[None]; R = .050 + .006 * noise(ax * 5)[:, None] + .002 * g.normal(size=(n, 1)); H.place(strands('bun', B + (e1[:, None] * np.cos(a)[..., None] + e2[:, None] * np.sin(a)[..., None]) * R[..., None] * A(1.05, 1.0, .92), .0011 * np.ones(18)[None], hm)); H.put('tie', tor(B + A(0, 0, -.040), .030, .010, None, 1), [B - .07, B + .05], .0024, M_cloth('tie', '#b9504a'))
    c = H.world(A(0, -.205, -.125)[None])[0]; C = H.R @ rot(-6, 0, 0); z = 1.42; from mathutils import Matrix; e = bpy.data.objects.new('cam', None); bpy.context.collection.objects.link(e); b0 = set(bpy.data.objects); cb = uni(rbox((0, 0, 0), (.050, .017, .031), .008), rbox((-.004, 0, .033), (.017, .014, .009), .005)); bx = [(-.07,) * 3, (.07,) * 3]
    mesh('camera', cb, *bx, .0014, mat('camera', '#3f4a63', rough=.45, coat=.2)); mesh('camstripe', rbox((0, 0, -.004), (.0508, .0178, .013), .004), *bx, .0014, mat('camstripe', '#c98a62', rough=.6)); mesh('camkey', rbox((.034, 0, .033), (.008, .008, .005), .002), *bx, .0014, mat('camkey', '#c4524a', rough=.4)); l = lathe('lens', [(0, 0), (.0245, 0), (.0250, .004), (.0225, .022), (.0190, .0235), (.0170, .020), (.0150, .012), (0, .012)], mat('lens', '#d8d4cc', rough=.3, metal=.3)); l.location = (0, -.012, -.001); l.rotation_euler = (PI / 2, 0, 0); v, t, n_, _ = ball((0, -.027, -.001), (.0160, .006, .0160)); raw('glasslens', v, t, mat('glasslens', '#2a3a58', rough=.05, coat=1), None, n_)
    for o in set(bpy.data.objects) - b0: o.parent = e
    e.matrix_world = Matrix([[*(C[i] * z), c[i]] for i in range(3)] + [[0, 0, 0, 1]]); W = lambda x, y, q: C @ A(x, y, q) * z + c
    gr = dict(curl=[(44, 34, 20), (46, 36, 22), (48, 38, 24), (50, 38, 24)], spread=2, thumb=((.80, -.10, .58), (.96, .05, .10))); FR = frame(C @ A(.10, -1, .16), C @ A(1, .1, -.05), 'R'); FL = frame(C @ A(-.10, -1, .16), C @ A(-1, .1, -.05), 'L'); p.arm('R', W(-.066, .040, -.006), (-1, .1, -.8)); p.arm('L', W(.066, .040, -.006), (1, .1, -.8)); ck = check('#c65f55', '#b04a45', '#8f3a3c', .034)
    p.top('maryt', None, sleeve=1.90, paint=ck, folds=.002); p.collar('#f6ece0', r=.010, R0=.052); p.skinarm('R', FR, gr); p.skinarm('L', FL, gr); p.belt('#5b4038', .038, r=.108, w=.009); p.skirt(None, .040, -.095, .092, .158, n=12, amp=.007, paint=ck); p.legs('#6d5a86', stand(p, .046), r=(.044, .036, .031), hem=1.0, folds=0, m=mat('tights2', '#6d5a86', rough=.7, sheen=.4)); p.shoes('#a06b45'); return p
def scarf(p):
    f = uni(lambda P: tor((0, .002, .238), .058, .0175, rot(10, 6, 0))(p.loc(P)), (lambda P: tor((0, -.002, .222), .070, .0165, rot(16, -8, 0))(p.loc(P)), .008), (lambda P: rbox((.040, -.083, .165), (.0215, .0085, .046), .008, rot(8, 10, -12))(p.loc(P)), .010)); g = lambda P: (f(P) + .0022 * noise(P * A(30, 30, 46))) * .85; mesh('scarf', g, p.at(-.12, -.13, .10), p.at(.12, .12, .28), .0026, M_cloth('scarf', '#8a63a8', bump=('knit', 260, .7, .0018)), soft=.002)

def save(who, folder):
    """one person, ready to be put into a picture (python guests.py folder liz steve …)"""
    from look import reset
    reset(); r = globals()[who](); (r[0] if isinstance(r, tuple) else r).done(); bpy.ops.wm.save_as_mainfile(filepath=f'{folder}/{who}.blend', compress=False)
def put(who, folder, pos, yaw=0, scale=1.0):
    with bpy.data.libraries.load(f'{folder}/{who}.blend') as (a, b): b.objects = a.objects
    root = None
    for o in b.objects: bpy.context.collection.objects.link(o); root = o if o.name.startswith('person') else root
    root.matrix_world = Matrix.Translation(pos) @ Matrix.Rotation(np.radians(yaw), 4, 'Z') @ Matrix.Scale(scale, 4)
if __name__ == '__main__':
    import os
    for w in sys.argv[2:]: save(w, os.path.abspath(sys.argv[1]))
