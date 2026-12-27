"""The seven places where the party train stops, and the things people bring to a party."""
from cast import *
def two(a, b, t): return rgb(a) + (rgb(b) - rgb(a)) * t[..., None]
def skyimg(top, mid, low, hz=.72, clouds=(), stars=0, moon=None, w=3.6, h=2.6, n=260, cc='#ffffff', ca=.85):
    x, y = grid(w, h, n); t = y / h; s = np.where((t < hz * .55)[..., None], two(top, mid, ss(0, hz * .55, t)), two(mid, low, ss(hz * .55, hz, t)))
    if stars:
        for q in RNG.random((stars, 3)): s += (ss(.004 + .005 * q[2], 0, np.hypot(x - q[0] * w, y - q[1] * h * .6)) * (.4 + q[2]))[..., None] * rgb('#fff4d8')
    if moon: mx, mz, mr, mc = moon; d = np.hypot(x - mx, y - mz); cr = .92 + .08 * noise(np.stack([x * 9, y * 9, 0 * x], -1).reshape(-1, 3)).reshape(x.shape); s += (np.exp(-np.maximum(0, d - mr) / (mr * .9)) * .55)[..., None] * rgb(mc); s = s + (rgb(mc)[None, None] * cr[..., None] * 1.15 - s) * ss(mr, mr - .012, d)[..., None]
    for cx, cy, k in clouds:
        for d, q, dz in ((-1.05, .62, .04), (-.35, .95, 0), (.45, 1.05, -.02), (1.15, .66, .05)): e = np.hypot((x - cx - d * k * .85) / (k * q), (y - cy - dz * k * 4 * .25) / (k * q * .62)); s = s + (rgb(cc) * (1 - .16 * ss(-.4, .8, (y - cy) / k))[..., None] - s) * (ca * ss(1.08, .82, e))[..., None]
    return s
def back(img_, y=1.75, w=3.6, h=2.6, z=-.22, em=.85):
    o = plane('sky', np.clip(img_, 0, 1), (-w / 2, y, z), (w, 0, 0), (0, 0, h), 1, 0); nt = o.data.materials[0].node_tree; T = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]; p = nt.nodes['Principled BSDF']; nt.links.new(T.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = em; nt.links.remove(p.inputs['Base Color'].links[0]); setp(p, Base_Color=(0, 0, 0, 1), Specular_IOR_Level=0); return o
def sun(key=24, fill=24, rim=11, kc=(1, .93, .82), fc=(.88, .93, 1), rc=(1, .95, .85), amb='#b9cdf0', am=.55, left=-1):
    area((left * 1.2, -2.0, 1.9), (0, .1, .5), .6, key * 1.35, kc); area((-left * 1.9, -3.0, 1.3), (0, .3, .6), 1.6, fill * 1.4, fc); area((-1.45, 1.35, 1.75), (0, 0, .7), .7, rim, rc); area((1.45, 1.35, 1.75), (0, 0, .7), .7, rim, rc); area((0, -.3, 2.6), (0, .1, 0), 1.2, key * .5, kc); world(amb, am)
def ground(N, col, m='felt', amp=.018, fur=None, h=.024, bed=(1.75, 1.22), y=.60, k=2.2, col2=None):
    G = Node(N, (0, y, 0)); c2 = col2 or col; G.add(both(lambda P: (P[:, 2] - amp * noise(P * V(1, 1, 0), k) + amp * .6) * .9, box((0, 0, -.05), (*bed, .10), .02)), mixc(col, (c2, lambda P: ss(-.2, .6, noise(P * V(1, 1, 0), 3.1)))), m, h, fur, lo=(-1.9, -1.4, -.3), hi=(1.9, 1.4, .3)); return G
def grass(N, col='#6f9f52', col2='#86b45e', n=70000, l=.034): return ground(N, col, 'felt', .012, Fur(n, l, .72, (0, -.1, 1), lambda P: (P[:, 2] > -.05) * (ss(1.2, -.6, P[:, 1]) + .15), r=.0021, clump=.7), col2=col2)
def hill(N, x, y, z, rx, ry, rz, col, fur=9000): K = Node(N, (x, y, z)); K.add(ell((0, 0, 0), (rx, ry, rz)), col, 'felt', .022, Fur(fur, .034, .7, (0, 0, 1), r=.0026) if fur else None, lo=-1.6, hi=1.6); return K
def flower(N, p, s=.02, c='#ffffff', mid='#f2c24e', rot=(0, 0, 0), stem=0):
    K = Node(N, p, rot); K.add(uni(*[ell((s * .95 * cos(a), 0, s * .95 * sin(a)), (s * .62, s * .22, s * .62)) for a in np.linspace(0, TAU, 6)[:-1]], k=s * .1), c, 'leaf', s / 5); K.add(ell((0, -s * .16, 0), (s * .42, s * .25, s * .42)), mid, 'felt', s / 6)
    if stem: K.add(cap((0, .004, 0), (0, .004, -stem), s * .13), '#5f9a4a', 'leaf', s / 6)
    return K
def flowers(N, L, cs=('#ffffff', '#f2c24e', '#e88aa0', '#b9a2e0'), s=.021, z=.05): return [flower(N, (x, y, z + .012 * (i % 3)), s, cs[i % len(cs)], '#e9a83a' if i % len(cs) != 1 else '#c9753a', (-24, 0, 0), .05) for i, (x, y) in enumerate(L)]
HEART = lambda s, th=.35: (lambda P: smax((uni(*[ell((d * s * .42, 0, s * .28), (s * .52, s, s * .52)) for d in (-1, 1)], k=s * .1)(P * V(1, .001, 1)) if 0 else _heart2(P[:, 0] / s, P[:, 2] / s) * s * .8), np.abs(P[:, 1]) - s * th * .5, s * .12))
def _heart2(x, z):
    x = np.abs(x); z = z + .62; a = np.hypot(x - .25 * 1.6, z - .75 * 1.6) - .3535 * 1.6; b = np.minimum(np.hypot(x, z - 1.6), 9); q = np.maximum(x + z, 0) * .5; c = np.hypot(x - q, z - q); inside = np.sign(x - z); return np.where(x + z > 1.6, a, np.minimum(b, c) * inside)
def heart(N, p, s, c='#c8344a', m='gloss', rot=(0, 0, 0), th=.55, h=None): K = Node(N, p, rot); K.add(HEART(s, th), c, m, h or s / 14); return K
def garland(N, a, b, n, dip, make, line='#fbf4e8', lr=.005):
    a, b = V(*a), V(*b); L = [a + (b - a) * q - V(0, 0, dip * 4 * q * (1 - q)) for q in np.linspace(0, 1, 25)]; K = Node(N); K.add(tube([tuple(q) for q in L[::3]], lr, 4), line, 'cloth', .008, lo=-2, hi=2.2); return [make(a + (b - a) * q - V(0, 0, dip * 4 * q * (1 - q)), i) for i, q in enumerate(np.linspace(.04, .96, n))]
def flag(N, p, c, s=.075, r=0): K = Node(N, tuple(p), (4, r, 0)); K.add(lambda P: smax(np.abs(P[:, 1] - .005 * np.sin(P[:, 2] * 40)) * .8 - .0035, np.maximum((np.abs(P[:, 0]) - s * .58 * (P[:, 2] + s * 1.5) / (s * 1.5)) * .9, P[:, 2]), .003), c, 'felt', .006); return K
def bulb(N, p, c='#ffd890', s=.022, g=5): K = Node(N, tuple(p)); K.add(ell((0, 0, -s * 1.2), (s, s, s * 1.25)), c, f'glow:{g}', s / 4); K.add(cyl((0, 0, 0), s * .5, s * .35, .003), '#3a3a40', 'clay', s / 5); return K
def balloon(N, p, c, s=.12, to=None, m='jelly'):
    K = Node(N, p); K.add(uni(ell((0, 0, 0), (s, s, s * 1.2)), cap((0, 0, -s * 1.16), (0, 0, -s * 1.34), s * .08, s * .15), k=.012), c, m, s / 14)
    if to is not None: q = V(*to) - V(*p); S_ = Node(N, p); S_.add(tube([(0, 0, -s * 1.3), tuple(q * .5 + V(.02, 0, -.02)), tuple(q)], .0032, 5), '#f7efe2', 'clay', .006); 
    return K
def gift(N, p, s, c, rb, r=(0, 0, 0), h3=None):
    a, b, d = h3 or (s, s, s); K = Node(N, p, r); K.add(box((0, 0, 0), (a, b, d), .010), c, 'matte', .010); K.add(uni(box((0, 0, 0), (a * .15, b * 1.014, d * 1.014), .003), box((0, 0, 0), (a * 1.014, b * .15, d * 1.014), .003)), rb, 'cloth', .007); q = min(a, d) * 1.05
    K.add(uni(*[cut(ell((e * q * .32, 0, d + q * .20), (q * .34, q * .15, q * .20), (0, -e * 20, 0)), ell((e * q * .34, 0, d + q * .20), (q * .22, q * .3, q * .10), (0, -e * 20, 0))) for e in (-1, 1)], sph((0, 0, d + q * .10), q * .13)), rb, 'cloth', q / 26); return K
def tophat(N, z, c='#2f7a4a', band='#1f3d2c', s=1., rot=(-6, 0, 0), y=.0, brim=.215, r=.135, hh=.19, buckle='#e5c078', x=0, m='felt'):
    K = Node(N, (x, y, z), rot, s); K.add(uni(cyl((0, 0, .008), brim, .010, .008), cyl((0, 0, hh / 2 + .01), r, hh / 2 + .01, .015, r * 1.10), k=.012), c, m, .008); K.add(cyl((0, 0, .048), r * 1.035, .026, .004), band, 'cloth', .006)
    if buckle: K.add(cut(box((0, -r * 1.02, .048), (.042, .014, .036), .005), box((0, -r * 1.02, .048), (.024, .03, .018), .004)), buckle, 'brass', .005)
    return K
def partyhat(N, z, c='#c9583f', c2='#fbf4e8', s=1., rot=(-6, 0, 0), y=0, x=0, h=.24, r=.105, pom='#e0b45c'):
    K = Node(N, (x, y, z), rot, s); a = lambda P: np.arctan2(P[:, 1], P[:, 0]); K.add(both(cyl((0, 0, h / 2), r, h / 2, .003, .012), lambda P: -P[:, 2]), mixc(c, (c2, lambda P: ss(-.2, .2, np.sin(P[:, 2] * 70 + a(P))))), 'matte', .006); K.add(sph((0, 0, h + .005), .030), pom, 'felt', .005, Fur(1400, .022, .9)); K.add(tor((0, 0, .006), r * .98, .011), pom, 'felt', .005); return K
def shamrock(N, p, s=.06, c='#3f9a55', rot=(0, 0, 0), stem=True, m='felt', th=.5): 
    K = Node(N, p, rot); L = []
    for a in (0, 120, -120): M_ = rotm((0, a, 0)); L.append(lambda P, M_=M_: HEART(s * .62, th)((P @ M_) - V(0, 0, s * .47)))
    K.add(uni(*L, *([tube([(0, 0, 0), (s * .10, 0, -s * .6), (s * .35, 0, -s * 1.15)], s * .09)] if stem else []), k=s * .06), c, m, s / 13); return K
def apple(N, p, s=.06, c='#c8302e', leaf=True, m='gloss', rot=(0, 0, 0), spots=True):
    K = Node(N, p, rot); f = cut(uni(mir(ell((s * .22, 0, 0), (s * .80, s, s * .90))), k=s * .2), ell((0, 0, s * 1.02), (s * .34, s * .34, s * .26)), s * .22); K.add(f, mixc(c, ('#e9b84e', lambda P: spots * .75 * ss(.1, .9, noise(P, 1.3 / s) * .5 + P[:, 2] / s * .6)), ('#7a8a3a', lambda P: ss(.42 * s, .16 * s, np.hypot(P[:, 0], P[:, 1])) * (P[:, 2] > 0) * .6)), m, s / 13); K.add(tube([(0, 0, s * .62), (s * .05, 0, s * .95), (s * .18, 0, s * 1.25)], s * .06), '#5a3a22', 'wood', s / 14)
    if leaf: K.add(ell((s * .46, 0, s * 1.18), (s * .36, s * .05, s * .17), (0, -24, 0)), '#6a9a4c', 'leaf', s / 14)
    return K
def pumpkin(N, p, s=.2, c='#e2781f', faced=0, rot=(0, 0, 0), sq=.80, light=3., stem=1.):
    """faced: 0 whole, 1 a carved smile with a light inside"""
    K = Node(N, p, rot); a = lambda P: np.arctan2(P[:, 0], -P[:, 1]); q = lambda P: np.abs(np.sin(a(P) * 5)) ** .55; B = ell((0, 0, 0), (s, s, s * sq)); f = lambda P: B(P) + s * .10 * (1 - q(P)) * ss(1.0, .25, np.abs(P[:, 2]) / (s * sq)) + s * .22 * np.exp(-(np.hypot(P[:, 0], P[:, 1]) / (s * .30)) ** 2) * (np.abs(P[:, 2]) > s * .3)
    cl = mixc(c, ('#a8500f', lambda P: ss(.55, .15, q(P)) * .8), ('#f29a3c', lambda P: ss(.75, 1., q(P)) * .5))
    if faced:
        z0 = s * sq; tri = lambda x, z, w, h, d=1: (lambda P: np.maximum(np.abs(P[:, 0] - x) * .87 + d * (P[:, 2] - z) * .5 - w * .5, d * (z - h * .5 - P[:, 2]) * 1.))
        E = [ell((d * s * .36, 0, z0 * .26), (s * .15, s * 3, s * .17)) for d in (-1, 1)]; mo = cut(ell((0, 0, -z0 * .12), (s * .52, s * 3, s * .40)), ell((0, 0, z0 * .12), (s * .62, s * 3, s * .36))); teeth = uni(box((-s * .17, 0, -z0 * .28), (s * .065, s * 2, s * .075), .004), box((s * .12, 0, -z0 * .60), (s * .065, s * 2, s * .080), .004)); front = lambda P: P[:, 1]
        H_ = both(uni(*E, tri(0, z0 * .02, s * .15, s * .14), cut(mo, teeth)), front); K.add(cut(cut(f, grow(B, -s * .16)), H_, s * .02), lambda P: lerp(cl(P), np.broadcast_to(rgb('#ffd27a'), P.shape), ss(-s * .07, -s * .12, f(P))), 'gloss', s / 26); K.add(sph((0, 0, -z0 * .2), s * .22), '#ffcf70', f'glow:{light}', s / 10); K.add(both(shell(ell((0, 0, 0), (s * .80, s * .80, s * .80 * sq)), s * .01), lambda P: P[:, 1] * 0 - 1), '#ffb648', 'glow:1.5', s / 18)
    else: K.add(f, cl, 'gloss', s / 24)
    if stem: K.add(tube([(0, 0, s * sq * .70), (s * .04, 0, s * sq * 1.08), (s * .20, 0, s * sq * 1.32)], [s * .15, s * .09, s * .11]), '#6f7a3c', 'wood', s / 20); K.add(tube([(s * .05, -.02 * s, s * sq * .95), (-s * .3, -s * .2, s * sq * 1.10), (-s * .46, -s * .42, s * sq * .9), (-s * .38, -s * .5, s * sq * 1.06), (-s * .56, -s * .52, s * sq * .95)], s * .025), '#7f9a44', 'leaf', s / 34)
    return K
def confetti(N, n, w=.95, cs=('#c9583f', '#5b8f96', '#e0b45c', '#a5466f', '#fbf4e8'), y=(-.35, .5), z1=1.6, floor=.02, seed=5):
    r = np.random.default_rng(seed); L = [(slab(N, (0, 0, 0), (.019, .012, .002), cs[i % len(cs)], 'matte', .0008, 1), r.uniform(-w, w), r.uniform(*y), i / n + r.uniform(0, .5 / n), r.uniform(0, 360)) for i in range(n)]
    def go(t):
        for k, x, y_, ph, r0 in L: u = (t + ph) % 1; k.p = (x + .05 * sin(TAU * (u * 2 + ph)), y_, z1 - (z1 - floor) * u); k.r = (r0 + 360 * u, r0 * 2 + 360 * u, r0)
    return go
def litter(N, n, w=.95, cs=('#c9583f', '#5b8f96', '#e0b45c', '#a5466f', '#fbf4e8'), y=(-.5, .8), z=.020, seed=9): r = np.random.default_rng(seed); [slab(N, (r.uniform(-w, w), r.uniform(*y), z), (.019, .012, .0015), cs[i % len(cs)], 'matte', .0006, 1, (r.uniform(-8, 8), r.uniform(-8, 8), r.uniform(0, 180))) for i in range(n)]
def snowfall(N, n=34, seed=4):
    r = np.random.default_rng(seed); L = []
    for i in range(n): k = Node(N); k.add(sph((0, 0, 0), .006 + .006 * r.random()), '#ffffff', 'felt', .004); L.append((k, r.uniform(-1.2, 1.2), r.uniform(-.4, 1.4), r.random(), r.uniform(0, 6)))
    def go(t):
        for k, x, y, ph, a in L: u = (t + ph) % 1; k.p = (x + .03 * sin(TAU * u + a), y, 1.85 - 1.85 * u); k.s = max(1e-3, min(1, 8 * u, 8 * (1 - u)))
    return go
def lamp_post(N, x, y, h=1.30, on=True, c='#2f3a48'):
    K = Node(N, (x, y, 0)); K.add(uni(cyl((0, 0, .03), .07, .03), cap((0, 0, .05), (0, 0, h), .020, .014), tor((0, 0, .30), .024, .010), tor((0, 0, h * .8), .018, .008), cyl((0, 0, h + .01), .055, .012), k=.01), c, 'clay', .008); K.add(uni(*[cap((.040 * a, .040 * b, h + .02), (.058 * a, .058 * b, h + .16), .005) for a in (-1, 1) for b in (-1, 1)], cyl((0, 0, h + .19), .085, .03, .004, .02), sph((0, 0, h + .235), .016)), c, 'clay', .006); K.add(cyl((0, 0, h + .09), .040, .062, .01, .052), '#ffe0a0', 'glow:%s' % (5 if on else 1), .008); on and point((x, y - .12, h + .08), .05, 5, (1, .78, .48)); return K
def cottage(N, x, y, w, h, c, roof='#7f5a64', door='#8a4a4a', snow=True, win='#ffd995', trim='#fbf4e8', seed=0, g=1.6, dpos=.0, tiles=True):
    """a little house front: walls, roof, a door, lit windows"""
    K = Node(N, (x, y, -.075)); slab(K, (0, 0, h / 2), (w, .22, h / 2), c, 'matte', .010); rh = w * .82; f = both(lambda P: np.maximum(np.abs(P[:, 0]) * .634 + (P[:, 2] - h) * .773 - rh * .773, h - .01 - P[:, 2]), lambda P: np.abs(P[:, 1]) - .205); K.add(f, c, 'matte', .014)
    for s in (-1, 1): a = 39.4; L = (w + .07) / cos(math.radians(a)) / 2; slab(K, (s * (w + .07) / 2 , -.03, h + rh / 2 - .008), (L, .27, .018), roof, 'wood', .008, 2, (0, s * a, 0)); snow and slab(K, (s * (w + .07) / 2, -.03, h + rh / 2 + .024), (L * .98, .262, .024), '#fbfcff', 'felt', .020, 3, (0, s * a, 0))
    def wn(px, pz, a, b, lit=1): slab(K, (px, -.222, pz), (a + .018, .010, b + .018), trim); slab(K, (px, -.230, pz), (a, .008, b), win if lit else '#8fb0c8', 'glow:%s' % (g if lit else .35), .003); slab(K, (px, -.240, pz), (.006, .006, b), trim, 'clay', .002); slab(K, (px, -.240, pz), (a, .006, .006), trim, 'clay', .002); slab(K, (px, -.25, pz - b - .022), (a + .035, .030, .010), trim); snow and slab(K, (px, -.252, pz - b - .007), (a + .030, .026, .008), '#fbfcff', 'felt', .007)
    dx = dpos * w; slab(K, (dx, -.222, .17), (.085, .012, .175), trim); slab(K, (dx, -.232, .165), (.066, .010, .155), door, 'wood'); Node(K, (dx + .044, -.250, .16)).add(sph((0, 0, 0), .010), '#e5c078', 'brass', .004)
    for s in (-1, 1):
        if abs(s * w * .58 - dx) > .16: wn(s * w * .58, .20, .055, .070)
    if h > .5: [wn(s * w * .45, h * .78, .058, .075, (seed + (s > 0)) % 3 != 0) for s in (-1, 1)]
    wn(0, h + rh * .30, .042, .050, seed % 2 == 0); return K
def door_house(N, x, y, c='#d9a68c', door='#3f6b8f', open_=0, w=.42, h=1.35, snow=True, trim='#fbf4e8', inside='#ffcf8a', wreath=None):
    """a big house front with a door, seen close; open_ = how wide the door stands"""
    K = Node(N, (x, y, 0)); slab(K, (0, .12, .95), (w, .10, .95), c, 'matte', .008)
    for i in range(12): slab(K, (0, .018, .06 + i * .15), (w, .004, .003), '#00000000'[:7], 'matte', .001) if 0 else None
    slab(K, (0, .02, h / 2), (.24, .03, h / 2 + .03), trim); slab(K, (0, -.012, h / 2 - .01), (.195, .006, h / 2 - .02), inside, 'glow:.9', .003); slab(K, (0, -.02, h + .07), (.30, .10, .022), trim); snow and slab(K, (0, -.02, h + .105), (.30, .105, .020), '#fbfcff', 'felt', .018); slab(K, (0, -.12, .02), (.29, .14, .022), '#b9a99a', 'matte')
    D = Node(K, (-.195, -.02, 0), (0, 0, -open_)); slab(D, (.195, 0, h / 2 - .01), (.195, .014, h / 2 - .02), door, 'wood', .006); [slab(D, (.195 + dx, -.016, z), (.070, .006, hh), door, 'wood', .008) for dx in (-.088, .088) for z, hh in ((h * .27, h * .18), (h * .70, h * .20))]; Node(D, (.350, -.040, h * .47)).add(sph((0, 0, 0), .020), '#e5c078', 'brass', .005); K.D = D; return K
def tree(N, x, y, h=1.5, leaf='#f3b7c4', trunk='#6f4f3c', r=.42, n=9, fur=26000, seed=1, l2=None):
    q = np.random.default_rng(seed); K = Node(N, (x, y, -.05)); T = [tube([(0, 0, 0), (.02, 0, h * .35), (-.02, 0, h * .62)], [.075, .050, .038])]; C = [ell((0, 0, h * .84), (r * .74, r * .62, r * .62))]
    for i in range(n): a = i * TAU / n + q.uniform(-.2, .2); p = (r * .66 * cos(a), -.10 * r + r * .30 * sin(a * 2 + seed), h * .84 + r * .52 * sin(a)); T.append(tube([(0, 0, h * .42), (p[0] * .5, p[1] * .5, h * .60), p], [.030, .020, .010])); C.append(sph(p, r * q.uniform(.34, .43)))
    K.add(uni(*T, k=.03), trunk, 'wood', .013, lo=-1.8, hi=2.2); f = uni(*C, k=.02); K.add(f, mixc(leaf, (l2 or leaf, lambda P: .85 * ss(-.5, .6, noise(P, 13)))), 'leaf', .016, Fur(fur, .030, .85, (0, 0, 1), r=.0052, wild=.6, k=3, root=.82, clump=.2), lo=-1.8, hi=2.4); return K
def fence(N, y, x0=-1.6, x1=1.6, c='#f7efe2', z=.30, st=.15, rails=(.10, .22)): [slab(N, (x0 + i * st, y, z / 2), (.028, .012, z / 2), c) for i in range(int((x1 - x0) / st) + 1)]; [slab(N, ((x0 + x1) / 2, y + .02, r), ((x1 - x0) / 2, .010, .016), c) for r in rails]
def specs(P, col='#2f8a56', frame='#e5c078', dark=True, s=1., star=False):
    """glasses on a passenger of cast.py"""
    K = Node(P.head); r = P.r * 1.10 * s; y = P.ey - P.r * .98
    for d in (-1, 1): 
        c = (d * P.ex, y, P.ez); sh = (lambda Q, c=c: star3_(Q - V(*c), r * 1.35)) if star else None; K.add(tor(c, r, r * .13, 1) if not star else cut(both(sh, lambda Q: np.abs(Q[:, 1] - y) - .008), lambda Q, c=c: star3_(Q - V(*c), r * 1.02)), frame, 'gloss', .005); K.add(both(cyl(c, r * .98, .005, .002, ax=1) if not star else sh, lambda Q: np.abs(Q[:, 1] - y) - .004), col, 'gloss', .005) if dark else None
        w = zside(P); K.add(tube([(d * (P.ex + r), y + .004, P.ez + r * .2), (d * (w * .92), y * .45, P.ez + r * .22), (d * w * .98, .02, P.ez + r * .1)], .0075), frame, 'gloss', .005)
    K.add(tube([(-P.ex + r * .92, y, P.ez + r * .25), (0, y - .012, P.ez + r * .42), (P.ex - r * .92, y, P.ez + r * .25)], .0085), frame, 'gloss', .005); return K
def star3_(P, r): a = np.arctan2(P[:, 0], P[:, 2]); k = np.abs(((a / TAU * 5 + 99.5) % 1) - .5) * 2; q = np.hypot(P[:, 0], P[:, 2]); return (q - r * (.55 + .45 * (1 - k))) * .75
def zside(P): x = np.linspace(.6, 0, 300, dtype=np.float32); d = P.F(np.stack([x, 0 * x, 0 * x + P.ez], 1)); return float(x[np.argmax(d < 0)]) + .012
def wreath_(N, p, R=.15, th=.034, rot=(0, 0, 0), cs=('#ffffff', '#f2c24e', '#e88aa0', '#b9a2e0', '#e2705a'), n=11, ax=1, s=.030, sc=1.):
    K = Node(N, p, rot, sc); K.add(tor((0, 0, 0), R, th * .62, ax), '#5f8f4e', 'leaf', .008, Fur(9000, th, .8, (0, -1, 0) if ax == 1 else (0, 0, 1), r=.0032, wild=.55, k=3)); r = np.random.default_rng(3)
    for i, a in enumerate(np.linspace(0, TAU, n + 1)[:-1]):
        c = cs[i % len(cs)]; q = (R * cos(a), -th * .85, R * sin(a)) if ax == 1 else (R * cos(a) * 1.03, R * sin(a) * 1.03, th * .5); k = flower(K, q, s * r.uniform(.9, 1.15), c, '#e9a83a' if c != '#f2c24e' else '#b9653a', (0, 0, 0) if ax == 1 else (-35 + 0, 0, math.degrees(a) + 90))
    return K
def cloak(b, c, low=.06, inner=None, w=.30, flare=.42, m='cloth', open_=.10):
    """a cape on the back that goes round the shoulders"""
    f = grow(uni(b.bf, ell((0, .05, .30), (.24, .20, .34)), k=.05), lambda P: .052 + flare * .35 * np.maximum(0, .55 - P[:, 2]) ** 1.3 + .010 * np.sin(np.arctan2(P[:, 0], P[:, 1]) * 11) * ss(.5, .2, P[:, 2])); g = both(both(cut(f, grow(f, -.013)), lambda P: P[:, 1] + .03 - open_ * 0 + -.0 * P[:, 0] if 0 else -P[:, 1] - .03 - .10 * ss(.50, .62, P[:, 2]), .006), lambda P: np.maximum(P[:, 2] - .645, low - P[:, 2] + .015 * np.sin(P[:, 0] * 40)), .006); b.body.add(g, c, m, .009); b.body.add(tor((0, 0, .635), .115, .022, 2, 1.1), c, m, .007)
def bonfire(N, p, s=1.):
    K = Node(N, p, sc=s); r = np.random.default_rng(2)
    for i in range(9): a = i * TAU / 9; slab(K, (.13 * cos(a), .13 * sin(a), .13), (.022, .022, .19), '#6a452e', 'wood', .008, 2, (math.degrees(-.55 * sin(a)) * -1, math.degrees(-.55 * cos(a)), 0))
    for i in range(9): a = i * TAU / 9 + .3; Node(K, (.27 * cos(a), .22 * sin(a), .02)).add(ell((0, 0, 0), (.05, .045, .032)), '#8f8a92', 'matte', .008)
    F = []
    for i in range(9): k = Node(K); q = r.uniform(.6, 1.); k.add(chain(spline([(0, 0, 0), (.015, 0, .10), (-.010, 0, .20), (.012, 0, .30)], 5), [.062, .066, .064, .060, .055, .05, .044, .038, .032, .026, .020, .016, .012, .008, .005, .002], .01), lambda P: rgb('#f0641a') + (rgb('#ffb43a') - rgb('#f0641a')) * ss(.24, .02, P[:, 2])[:, None], 'glow:.80', .009); F.append((k, r.uniform(-.11, .11), r.uniform(-.08, .08), q, r.random()))
    for i in range(5): k = Node(K); k.add(chain(spline([(0, 0, 0), (.010, 0, .07), (-.008, 0, .14), (.008, 0, .21)], 5), list(np.linspace(.050, .003, 16)), .01), lambda P: rgb('#ffb52e') + (rgb('#ffe27a') - rgb('#ffb52e')) * ss(.14, .0, P[:, 2])[:, None], 'glow:1.05', .008); F.append((k, (-.075, .07, 0, -.03, .045)[i], -.09, (.8, .75, 1., .65, .7)[i], i * .21))
    def go(t):
        for k, x, y, q, ph in F: u = TAU * (t + ph); k.p = (x, y, .07 + .02 * sin(u)); k.s = (q * (1 + .12 * sin(2 * u)), q, q * (1.05 + .28 * sin(u))); k.r = (0, 10 * sin(u + 1) - x * 90, 0)
    point((p[0], p[1] - .34, p[2] + .45), .12, 13, (1, .58, .24)); return go
def burst(N, p, r, c, n=26, c2='#ffe9b0', g=1.5, seed=0):
    """a firework: rays of light; go(u) opens it"""
    K = Node(N, p); q = np.random.default_rng(seed); L = []
    for i in range(n):
        a = i * TAU / n + q.uniform(-.05, .05); R = r * (1 if i % 2 else .68); k = Node(K, r=(0, -math.degrees(a), 0)); k.add(uni(cap((R * .30, 0, 0), (R * .94, 0, 0), .0035, .0085), sph((R, 0, 0), .017 if i % 2 else .013)), c if i % 2 else c2, f'glow:{g}', .005); L.append(k)
    K.add(sph((0, 0, 0), .022), c2, f'glow:{g}', .005)
    def go(u): v = 1 - (1 - min(1, u / .62)) ** 2.4; K.s = max(1e-3, v * (1 if u < .74 else max(1e-3, 1 - ((u - .74) / .26) ** 1.5))); [k.__setattr__('r', (0, k.r[1], 0)) for k in L]
    return go
def tub(N, p, r=.34, h=.17, c='#b9805a', water='#7fb6d6'):
    K = Node(N, p); K.add(cut(cyl((0, 0, h), r * .88, h, .012, r), cyl((0, 0, h + .03), r * .80, h, .012, r * .92)), lambda P: rgb(c) * (.72 + .28 * ss(.02, .10, np.abs(np.sin(np.arctan2(P[:, 1], P[:, 0]) * 11))))[:, None], 'wood', .010); [K.add(cyl((0, 0, z), r * (.88 + .12 * z / (2 * h)) + .010, .020, .006), '#8f8a80', 'metal', .009) for z in (h * .45, h * 1.5)]; K.add(both(cyl((0, 0, h * 1.02), r * .915, h * .60, .01), lambda P: P[:, 2] - h * 1.62 - .006 * np.sin(P[:, 0] * 34) * np.cos(P[:, 1] * 30)), water, 'jelly', .010); K.wz = p[2] + h * 1.62; return K
# ---------- the places ----------
def street(hearts=True, fall=True, houses=((-1.05, 1.15, .36, .62, '#e2a48e'), (-.28, 1.32, .33, .78, '#f0dcb8'), (.48, 1.18, .36, .56, '#a9c3cf'), (1.22, 1.30, .36, .74, '#d58f9c')), lamp=(.98, .55)):
    N = Node(); back(skyimg('#7fa9d8', '#c3cfe8', '#fbd9cf', .8, ((.7, .75, .20), (2.7, .55, .24), (1.9, .95, .15)))); sun(25, 24, 12, amb='#bcd0f2', am=.55); g = ground(N, '#f4f7fd', 'felt', .030, None, .020, col2='#e3ebf8'); act(False)
    for i, q in enumerate(houses): cottage(N, *q[:5], roof=['#8a5a64', '#5f7a86', '#9a6a4c', '#6b5a7c'][i % 4], door=['#5b8f96', '#a5466f', '#c9705f', '#4f7f58'][i % 4], seed=i)
    if lamp: lamp_post(N, *lamp)
    if hearts: garland(N, (-1.45, .62, 1.62), (1.45, .62, 1.66), 9, .15, lambda p, i: heart(N, (p[0], p[1], p[2] - .055), .052, ['#c8344a', '#f4c6cc', '#e0707f'][i % 3], 'felt'))
    N.go = snowfall(N) if fall else (lambda t: None); return N
def green(bunting=True, pot_=False, rainbow=False):
    s = skyimg('#6fb0dc', '#b4dcea', '#f6f1d2', .78, ((.75, .62, .22), (2.65, .50, .26), (1.75, .86, .13)))
    if rainbow:
        x, y = grid(3.6, 2.6, 260); d = np.hypot(x - 2.05, y - 2.15)
        for i, c in enumerate(('#e0605a', '#f0a04a', '#f4d95a', '#6fbf6a', '#5f9fd8', '#8f78c8')): s = s + (rgb(c) - s) * (.62 * ss(.034, .022, np.abs(d - 1.42 + i * .052)))[..., None]
    N = Node(); back(s); sun(26, 22, 11, amb='#c3e0ee', am=.55); act(False); grass(N, '#5f9f4c', '#7dbb58'); hill(N, -1.0, 1.35, -.12, 1.1, .35, .62, '#6aaa52'); hill(N, .95, 1.42, -.15, 1.2, .32, .72, '#5a9a4a'); hill(N, .1, 1.62, -.1, .9, .2, .52, '#86bd64')
    if bunting: garland(N, (-1.45, .75, 1.60), (1.45, .75, 1.62), 11, .13, lambda p, i: flag(N, p, ['#2f8a56', '#fbf4e8', '#e58a3a'][i % 3], .085)); 
    flowers(N, [(-.9, -.36), (.88, -.40), (-.62, -.46), (.66, -.34), (.98, -.1), (-1.0, .0)], ('#ffffff', '#f2c24e')); return N
def meadow(pole=False, trees=True):
    N = Node(); back(skyimg('#78b6e4', '#bfe2f2', '#fdf3d8', .8, ((.65, .55, .20), (2.85, .70, .22), (1.6, .34, .15)))); sun(27, 22, 12, kc=(1, .95, .84), amb='#c9e2f2', am=.6); act(False); grass(N, '#79ad54', '#97c667'); hill(N, -.9, 1.45, -.14, 1.2, .3, .58, '#8fc068'); hill(N, 1.0, 1.50, -.12, 1.1, .3, .52, '#7fb45c')
    if trees: tree(N, -1.12, 1.05, 1.35, '#f7c9d2', '#7a5a46', .46, 9, 26000, 1, '#fdeef0'); tree(N, 1.18, 1.10, 1.25, '#fbf0ee', '#7a5a46', .42, 9, 24000, 5, '#f4c3cf')
    flowers(N, [(-.95, -.30), (-.70, -.44), (-.45, -.48), (.52, -.46), (.78, -.38), (.96, -.24), (-1.0, .15), (1.0, .2), (.30, -.50), (-.18, -.50)]); return N
def autumn(moon=True, lamps=True, trees=True, fence_=True, pumps=()):
    N = Node(); back(skyimg('#5c5aa0', '#b07fb4', '#ffb87a', .80, ((2.9, .95, .20), (.45, 1.10, .16)), 26, (2.62, .62, .23, '#ffe9b8') if moon else None, cc='#e6b7c8', ca=.6)); sun(24, 22, 14, kc=(1, .86, .68), fc=(.80, .82, 1), rc=(1, .70, .45), amb='#a596d0', am=.62); act(False); ground(N, '#a8784e', 'felt', .016, Fur(26000, .030, .55, (.2, -.1, 1), lambda P: (P[:, 2] > -.05) * 1., r=.0024, clump=.6), col2='#bf9358')
    if trees: tree(N, -1.22, 1.15, 1.45, '#d9782c', '#5a4038', .48, 9, 24000, 2, '#e9a63c'); tree(N, 1.30, 1.25, 1.20, '#c9583a', '#5a4038', .40, 9, 20000, 6, '#e2923c')
    if fence_: fence(N, .95, c='#7d5b52', z=.34)
    if lamps: garland(N, (-1.45, .70, 1.62), (1.45, .70, 1.62), 11, .16, lambda p, i: bulb(N, p, ['#ffd58a', '#ffb25a', '#ffe7b8'][i % 3], .024, 4), '#3a3040')
    [pumpkin(N, (x, y, s * .72), s, '#e2781f', f, (0, 0, r)) for x, y, s, f, r in pumps]; r = np.random.default_rng(8)
    for i in range(22): Node(N, (r.uniform(-1.05, 1.05), r.uniform(-.5, .8), .022), (r.uniform(-15, 15), r.uniform(-15, 15), r.uniform(0, 360))).add(uni(*[ell((.018 * cos(a), .022 * sin(a), 0), (.016, .008, .003), (0, 0, math.degrees(a))) for a in (-.9, 0, .9, 2.2, 4)], k=.004), ['#c9583a', '#e2923c', '#e9b84e', '#a8502e'][i % 4], 'leaf', .004)
    return N
def night(stars=60):
    N = Node(); back(skyimg('#27316f', '#4c4f9c', '#a873a6', .84, (), stars, None), em=.95); sun(22, 20, 13, kc=(1, .85, .66), fc=(.68, .76, 1), rc=(.80, .72, 1), amb='#7f86cc', am=.70); act(False); ground(N, '#5f7f58', 'felt', .014, Fur(46000, .032, .7, (0, -.1, 1), lambda P: (P[:, 2] > -.05) * 1., r=.0022, clump=.7), col2='#6f8f5c'); hill(N, -1.0, 1.50, -.12, 1.1, .2, .42, '#4a5f78', 5000); hill(N, 1.0, 1.55, -.14, 1.2, .2, .50, '#46587a', 5000); return N
def dining(win=True):
    N = room(paper('leaves', '#f1dfbf', '#dda565', '#c98a4a'), planks('#a86f48'), 1, '#f5e9d6'); light(window_at=(.60, 1.08) if win else None, wp=7, wcol=(1, .80, .58)); act(False)
    if win: window(N, .60, 1.08, .50, .50, ('#86a9d0', '#ffd6a4'), curtain='#c9703f')
    return N
def hall(bunt=True, col='#cfe0e6', low='#f3ead8', floor='#b98659'):
    N = room(paper('dots', col, '#fbf6ea'), planks(floor), 1, low); light(); act(False)
    if bunt: garland(N, (-1.02, .88, 1.46), (1.02, .88, 1.46), 11, .10, lambda p, i: flag(N, p, ['#c9583f', '#e0b45c', '#4f86a8', '#a5466f', '#5f8f6a'][i % 5], .080))
    return N

# ---------- hands that hold, clothes for one evening ----------
def wd(b, p): return b.body.world() @ Vector(p)
def reach(b, L=None, R=None, eL=(.7, .2, -.7), eR=(-.7, .2, -.7), d=.0, n=5):
    """the palms go to places in the world (or stay by the sides)"""
    M_ = b.body.world().inverted(); gl, gr = (Vector(L) if L is not None else None), (Vector(R) if R is not None else None); ql, qr = gl and gl.copy(), gr and gr.copy()
    for _ in range(n):
        b.pose(tuple(M_ @ ql) if ql else (.30, -.10, .30), tuple(M_ @ qr) if qr else (-.30, -.10, .30), eL, eR)
        if ql: ql += gl - hand(b, 'L', d)
        if qr: qr += gr - hand(b, 'R', d)
def flatcap(P, c='#2f7a4a', c2='#25613b', s=1., rot=(-4, 0, 0), y=0, dz=-.045):
    K = Node(P.head, (0, y, P.z + dz), rot, s); K.add(both(ell((0, .01, .0), (.185, .175, .085)), lambda Q: -.012 - Q[:, 2], .01), mixc(c, (c2, lambda Q: ss(.75, .85, np.abs(np.sin(Q[:, 0] * 26))) * .8 + ss(.75, .85, np.abs(np.sin(Q[:, 1] * 26 + 1))) * .5)), 'cloth', .007); K.add(both(ell((0, -.135, -.004), (.125, .115, .016), (10, 0, 0)), lambda Q: Q[:, 1] + .10), c2, 'cloth', .005); K.add(sph((0, .01, .084), .016), c2, 'cloth', .005); return K
def witchhat(P, c='#6b4a96', band='#e8953c', s=1., rot=(-8, 4, 0), y=0, dz=-.055, x=0):
    K = Node(P.head, (x, y, P.z + dz), rot, s); K.add(uni(both(lambda Q: np.abs(Q[:, 2] - .010 - .020 * np.sin(np.arctan2(Q[:, 1], Q[:, 0]) * 3 + 1)) * .85 - .008, lambda Q: np.hypot(Q[:, 0], Q[:, 1]) - .245, .006), chain(spline([(0, 0, .0), (0, 0, .12), (.02, 0, .24), (.085, 0, .33), (.150, 0, .335)], 6), list(np.interp(np.linspace(0, 1, 25), [0, .3, .6, .85, 1], [.145, .100, .062, .030, .012])), .02), k=.022), c, 'felt', .008); K.add(cut(cyl((0, 0, .050), .149, .024, .005, .136), cyl((0, 0, .05), .12, .05)), band, 'cloth', .006); K.add(cut(box((0, -.143, .052), (.036, .012, .032), .005), box((0, -.143, .052), (.020, .03, .016), .004)), '#e5c078', 'brass', .004); return K
def bow(N, p, c='#2f8a56', s=.07, m='cloth', rot=(0, 0, 0)): K = Node(N, p, rot); K.add(uni(*[ell((d * s * .62, 0, 0), (s * .60, s * .22, s * .42), (0, d * 14, 0)) for d in (-1, 1)], sph((0, -s * .06, 0), s * .24), k=.004), c, m, s / 13); return K
def neckbow(P, c='#2f8a56', s=.075): y = on(grow(P.b.bf, .040), 0, .575, -.6)[1]; return bow(P.body, (0, y - .012, .585), c, s)
def scarf(P, c='#c9583f', m='knit:30', tail_=1, x=.07): 
    P.body.add(tor((0, -.005, .625), .128, .042, 2, 1.15), c, m, .007)
    if tail_: y = on(grow(P.b.bf, .040), x, .50, -.6)[1]; P.body.add(chain([(x, y - .02, .60), (x + .01, y - .022, .50), (x + .015, y - .018, .40)], [.030, .034, .038], .01), c, m, .007)
def rope(N, c='#fbf4e8', r=.006, m='cloth', flat=None): k = Node(N); k.add(cap((0, 0, 0), (0, 0, 1), r) if not flat else box((0, 0, .5), (flat, r, .5), .002), c, m, .012 if not flat else .010, lo=-.1, hi=1.2); return k
def span(k, a, b): a, b = Vector(a), Vector(b); aim(k, a, b); k.s = (1, 1, (b - a).length)
def cardboard(N, c='#fbf4e8', w=.085, h=.11, pic='heart', pc='#c8344a'):
    K = Node(N); slab(K, (0, 0, 0), (w, .004, h), c, 'matte', .002, 1); slab(K, (0, .012, 0), (w, .003, h), c, 'matte', .002, 1, (0, 0, 7)); slab(K, (0, -.0045, 0), (w * .88, .0012, h * .90), pc, 'matte', .001, 1); slab(K, (0, -.0062, 0), (w * .82, .0012, h * .85), c, 'matte', .001, 1); heart(K, (0, -.012, .0), w * .60, pc, 'felt', th=.3) if pic == 'heart' else K.add(lambda P: smax(star3_(P, w * .72), np.abs(P[:, 1] + .010) - .008, .003), pc, 'felt', .005); return K
def cake_(N, p, s=.1, c='#e8919c', ic='#fffaf2', berries=True, r=(0, 0, 0)):
    K = Node(N, p, r); K.add(cyl((0, 0, s * .06), s * 1.35, s * .06, .004), '#f3e6cc', 'ceramic', s / 14); K.add(cyl((0, 0, s * .58), s, s * .46, s * .12), c, 'food', s / 14); K.add(uni(cyl((0, 0, s * 1.02), s * 1.04, s * .10, s * .08), *[cap((s * 1.0 * cos(q), s * 1.0 * sin(q), s * 1.0), (s * 1.02 * cos(q), s * 1.02 * sin(q), s * (.86 - .30 * abs(sin(q * 5.3)))), s * .10, s * .08) for q in np.linspace(0, TAU, 19)[:-1]], k=s * .06), ic, 'food', s / 15)
    if berries: [K.add(ell((s * .62 * cos(q), s * .62 * sin(q), s * 1.22), (s * .17, s * .17, s * .20)), '#cf2f34', 'gloss', s / 18) for q in np.linspace(.2, TAU + .2, 7)[:-1]]; K.add(ell((0, 0, s * 1.24), (s * .20, s * .20, s * .24)), '#cf2f34', 'gloss', s / 18)
    return K
