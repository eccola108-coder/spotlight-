"""The little stages of the house: walls, floors, lamps and furniture."""
from kit import *
def img(name, a):
    h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=False); px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055), 0, 1); im.pixels.foreach_set(px[::-1].ravel()); im.update(); return im
def grid(w, h, n=512): y, x = np.mgrid[0:int(n * h), 0:int(n * w)] / n; return x, y          # metres
def paper(kind, a, b, c=None, w=W, h=H):
    x, y = grid(w, h); a, b, c = rgb(a), rgb(b), rgb(c or b); sh = x.shape + (3,); g = np.broadcast_to(a, sh).copy()
    def put(m, col): g[:] = g + (col - g) * np.clip(m, 0, 1)[..., None]
    if kind == 'stripes': put(ss(.46, .50, np.abs((x / .20) % 1 - .5) * 2), b); put(ss(.975, .99, np.abs((x / .20 + .25) % 1 - .5) * 2), c)
    elif kind == 'dots': p = .15; r = np.floor(y / p); u = (x + (r % 2) * p / 2) % p - p / 2; v = y % p - p / 2; put(ss(.022, .018, np.hypot(u, v)), b)
    elif kind == 'leaves':
        p = .20; r = np.floor(y / p); u = (x + (r % 2) * p / 2) % p - p / 2; v = y % p - p / 2
        for s in (-1, 1):
            for k in (-.045, 0, .045): U = (u * s - .030) * .8 + (v - k) * .6; Q = -(u * s - .030) * .6 + (v - k) * .8; put(ss(1.1, .9, (U / .030) ** 2 + (Q / .011) ** 2), b)
        put(ss(.0035, .0020, np.abs(u)) * (np.abs(v) < .078), c)
    elif kind == 'stars': 
        p = .22; r = np.floor(y / p); u = (x + (r % 2) * p / 2) % p - p / 2; v = y % p - p / 2; t = np.arctan2(u, -v); k = np.abs(((t / 6.2832 * 5 + 50) % 1) - .5) * 2; put(ss(.003, 0, np.hypot(u, v) - .028 * (.46 + .54 * k ** 1.3)), b); put(ss(.006, .004, np.hypot(np.abs(u) - .075, np.abs(v) - .05)), c)
    elif kind == 'check': put(((x / .10) % 1 < .5) * .5 + ((y / .10) % 1 < .5) * .5, b)
    elif kind == 'diamond': u = np.abs((x / .22) % 1 - .5) + np.abs((y / .30) % 1 - .5); put(ss(.5, .47, u) * .55, b); put(ss(.485, .5, 1 - np.abs(u - .5) * 1.0) * (np.abs(u - .5) < .012), c)
    elif kind == 'tiles': u, v = x % .16, y % .16; e = np.minimum(np.minimum(u, .16 - u), np.minimum(v, .16 - v)); q = hashn(np.stack([np.floor(x / .16), np.floor(y / .16), 0 * x], -1).reshape(-1, 3)).reshape(x.shape); g *= (.93 + .10 * q)[..., None]; put(ss(.006, .003, e), b)
    elif kind == 'brick': r = np.floor(y / .075); u = (x + (r % 2) * .09) % .18; v = y % .075; e = np.minimum(np.minimum(u, .18 - u), np.minimum(v, .075 - v)); q = hashn(np.stack([np.floor((x + (r % 2) * .09) / .18), r, 0 * r], -1).reshape(-1, 3)).reshape(x.shape); g *= (.82 + .34 * q)[..., None]; put(ss(.008, .004, e), b)
    elif kind == 'panel': u = x % .13; g *= (.97 + .05 * hashn(np.stack([np.floor(x / .13), 0 * x, 0 * x], -1).reshape(-1, 3)).reshape(x.shape))[..., None]; put(ss(.005, .002, np.minimum(u, .13 - u)), b)
    return g
def planks(a, w=W, h=D1 - D0, n=400, wd=.15, dark=.55):
    x, y = grid(w, h, n); r = np.floor(y / wd); o = hashn(np.stack([r, 0 * r, 0 * r + 3], -1).reshape(-1, 3)).reshape(x.shape) * 1.1; k = np.floor((x + o) / 1.1); q = hashn(np.stack([r, k, 0 * r], -1).reshape(-1, 3)).reshape(x.shape); u = (x + o) % 1.1; v = y % wd; e = np.minimum(np.minimum(u, 1.1 - u), np.minimum(v, wd - v)); P = np.stack([(x + q * 9) * 3, (y + q * 5) * 46, q * 7], -1).reshape(-1, 3); gr = (noise(P) * .6 + noise(P * 2.3 + 5) * .4).reshape(x.shape); g = rgb(a) * (.80 + .30 * q + .13 * gr)[..., None]; return g * (1 - (1 - dark) * ss(.006, .002, e))[..., None]
def plane(name, a, p, u, v, rough=.75, bump=.25, coat=0.):
    """an image on a rectangle: corner p, edges u and v (the picture's x and up)"""
    p, u, v = V(*p), V(*u), V(*v); me = bpy.data.meshes.new(name); me.from_pydata([tuple(q) for q in (p, p + u, p + u + v, p + v)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; q = nt.nodes['Principled BSDF']; t = node(nt, 'ShaderNodeTexImage', image=img(name, a), interpolation='Cubic'); nt.links.new(t.outputs[0], q.inputs['Base Color']); setp(q, Roughness=rough, Specular_IOR_Level=.3, Coat_Weight=coat, Coat_Roughness=.15); b = node(nt, 'ShaderNodeBump'); setp(b, Strength=bump, Distance=.006); nt.links.new(t.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], q.inputs['Normal']); me.materials.append(m); o = bpy.data.objects.new(name, me); SC.collection.objects.link(o); return o
def flat(col, w=1, h=1): return np.broadcast_to(rgb(col), (8, 8, 3)).copy()
def room(wall, floor='#b98a5c', low=None, lowcol='#f1e6d6', side=None, ceil='#f5ede0', trim='#f7efe2', window=None, tile=False, lowh=.52, wd=.15):
    """wall = an image; low = panelling under it; returns the node where things are put"""
    N = Node(); d = D1 - D0
    plane('back', wall, (-W / 2, D1, 0), (W, 0, 0), (0, 0, H)); s = side if side is not None else wall[:, :int(wall.shape[1] * d / W)]
    plane('left', s, (-W / 2, D0, 0), (0, d, 0), (0, 0, H)); plane('right', s, (W / 2, D1, 0), (0, -d, 0), (0, 0, H)); plane('ceil', flat(ceil), (-W / 2, D0, H), (W, 0, 0), (0, d, 0)); plane('floor', floor if isinstance(floor, np.ndarray) else planks(floor, W, d, wd=wd), (-W / 2, D0, 0), (W, 0, 0), (0, d, 0), .38 if not tile else .2, .3, .25)
    def strip(z, h, t, c, m='clay'):
        N.add(box((0, D1 - t / 2, z), (W / 2, t / 2, h / 2), .006), c, m, .02, nrm=False, lo=-1.4, hi=1.9); [N.add(box((x * (W / 2 - t / 2), D0 + d / 2, z), (t / 2, d / 2, h / 2), .006), c, m, .02, nrm=False, lo=-1.4, hi=1.9) for x in (-1, 1)]
    if low is not None:
        L = low if isinstance(low, np.ndarray) else paper('panel', lowcol, '#cdb9a2', h=lowh); plane('low', L, (-W / 2, D1 - .014, 0), (W, 0, 0), (0, 0, lowh)); k = L[:, :int(L.shape[1] * d / W)]; plane('lowL', k, (-W / 2 + .014, D0, 0), (0, d, 0), (0, 0, lowh)); plane('lowR', k, (W / 2 - .014, D1, 0), (0, -d, 0), (0, 0, lowh)); slab(N, (0, D1 - .02, lowh), (W / 2, .02, .018), trim); [slab(N, (x * (W / 2 - .02), D0 + d / 2, lowh), (.02, d / 2, .018), trim) for x in (-1, 1)]
    slab(N, (0, D1 - .018, .05), (W / 2, .018, .05), trim); [slab(N, (x * (W / 2 - .018), D0 + d / 2, .05), (.018, d / 2, .05), trim) for x in (-1, 1)]; slab(N, (0, D1 - .025, H - .03), (W / 2, .025, .03), trim)
    return N
def slab(N, c, h, col, m='clay', r=.006, seg=2, rot=None):
    """a box with round edges made by Blender: cheap for long things"""
    import bmesh
    me = bpy.data.meshes.new('slab'); b = bmesh.new(); bmesh.ops.create_cube(b, size=2); [setattr(v, 'co', Vector((v.co.x * h[0], v.co.y * h[1], v.co.z * h[2]))) for v in b.verts]; bmesh.ops.bevel(b, geom=list(b.edges), offset=min(r, min(h) * .9), segments=seg, affect='EDGES', profile=.5); b.to_mesh(me); b.free(); n = len(me.vertices); a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile(np.append(rgb(col), 1), n).astype(np.float32)); u = me.attributes.new('uvw', 'FLOAT_VECTOR', 'POINT'); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); u.data.foreach_set('vector', np.stack([co[:, 0], co[:, 2] + co[:, 1], 0 * co[:, 0]], 1).ravel()); me.materials.append(M(m)); [setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new('slab', me); SC.collection.objects.link(o); o['act'] = TAG['act']; K = Node(N, c, rot or (0, 0, 0)); K.obs.append(o); return K
def window(N, x, z, w=.52, h=.62, sky=('#24345f', '#e8a06c'), frame='#fbf4e8', curtain=None, y=None, stars=0, bars=True):
    y = D1 - .012 if y is None else y; gx, gy = grid(w, h, 300); t = (gy / h)[..., None]; a = rgb(sky[0]) + (rgb(sky[1]) - rgb(sky[0])) * ss(.25, 1.0, t); 
    if stars: k = RNG.random((stars, 2)); [a.__setitem__((slice(None),), a + ss(.007, .002, np.hypot(gx - q[0] * w, gy - q[1] * h * .7))[..., None] * .9) for q in k]
    o = plane('sky', a, (x - w / 2, y, z - h / 2), (w, 0, 0), (0, 0, h), 1, 0); m = o.data.materials[0]; nt = m.node_tree; p = nt.nodes['Principled BSDF']; T = [n for n in nt.nodes if n.type == 'TEX_IMAGE'][0]; nt.links.new(T.outputs[0], p.inputs['Emission Color']); setp(p, Emission_Strength=.75)
    for dx in (-1, 1): slab(N, (x + dx * w / 2, y - .02, z), (.026, .03, h / 2 + .026), frame)
    for dz in (-1, 1): slab(N, (x, y - .02, z + dz * h / 2), (w / 2 + .026, .03, .026), frame)
    if bars: slab(N, (x, y - .014, z), (.012, .016, h / 2), frame); slab(N, (x, y - .014, z + h * .08), (w / 2, .016, .012), frame)
    slab(N, (x, y - .05, z - h / 2 - .035), (w / 2 + .07, .055, .016), frame)
    if curtain:
        for s in (-1, 1):
            f = lambda P, s=s: np.abs(P[:, 1] + .018 * np.sin(P[:, 0] * 95 + 2 * noise(P, 3))) * .7 - .008; K = Node(N, (x + s * (w / 2 + .02), y - .075, z)); g = both(f, box((0, 0, -.02), (.10, .05, h / 2 + .11), .01)); K.add(lambda P, s=s, g=g: g(np.stack([P[:, 0] * (1 + .9 * np.exp(-((P[:, 2] + .10) / .10) ** 2)) , P[:, 1], P[:, 2]], 1)) * .6, curtain, 'cloth', .009); K.add(tor((0, 0, -.10), .058, .012, 2, 1.2), '#e7c98a', 'cloth', .006)
        K = Node(N, (x, y - .075, z + h / 2 + .10)); K.add(cyl((0, 0, 0), .011, w / 2 + .20, ax=0), '#b58a4a', 'brass', .008); [K.add(sph((s * (w / 2 + .21), 0, 0), .024), '#b58a4a', 'brass', .006) for s in (-1, 1)]
def pendant(N, x, y, z, col='#d98a4a', r=.17, power=14):
    K = Node(N, (x, y, z)); f = lambda P: np.maximum(np.abs(np.hypot(P[:, 0], P[:, 1]) - r * np.sqrt(np.clip(1 - (P[:, 2] / (r * .8)) ** 2, 0, 1)) ) * .7 - .006, -P[:, 2]); K.add(uni(both(shell(ell((0, 0, 0), (r, r, r * .8)), .006), lambda P: -P[:, 2]), cyl((0, 0, r * .84), .022, .03)), lambda P: lerp(np.broadcast_to(rgb(col), P.shape), np.broadcast_to(rgb('#fff1d8'), P.shape), (np.linalg.norm(P / V(r, r, r * .8), axis=1) < 1.0).astype(np.float32)), 'ceramic', .008); K.add(cap((0, 0, r * .9), (0, 0, H - z), .005), '#4a3a34', 'clay', .008); K.add(sph((0, 0, .035), .045), '#ffe2ae', 'glow:9', .008); point((x, y, z - .02), .05, power, (1, .78, .50)); return K
def rug(N, x, y, w, d, cols, fringe=True):
    c = [rgb(q) for q in cols]
    def col(P): e = np.maximum(np.abs(P[:, 0]) / w, np.abs(P[:, 1]) / d); k = np.clip((e * len(c) * .999).astype(int), 0, len(c) - 1); return np.array(c)[k]
    K = Node(N, (x, y, .008)); K.add(box((0, 0, 0), (w, d, .014), .010), col, 'knit:22', .012, uv=lambda P: P[:, :3] * V(1, 1, 0)); return K
def plate(N, p, r=.10, col='#fbf6ee', rim='#5f86a8', rot=(0, 0, 0)):
    K = Node(N, p, rot); f = lambda P: (np.abs(P[:, 2] - .028 * ss(r * .55, r, np.hypot(P[:, 0], P[:, 1])) ** 1.2) - .0045) * .8; K.add(both(f, lambda P: np.hypot(P[:, 0], P[:, 1]) - r, .004), lambda P: lerp(np.broadcast_to(rgb(col), P.shape), np.broadcast_to(rgb(rim), P.shape), ss(r * .86, r * .89, np.hypot(P[:, 0], P[:, 1])) * ss(r * .985, r * .955, np.hypot(P[:, 0], P[:, 1]))), 'ceramic', .005); return K
def cup(N, p, r=.045, h=.040, col='#fbf6ee', rot=(0, 0, 0), handle=1, drink='#8a4a22', band=None):
    K = Node(N, p, rot); o = cut(cyl((0, 0, 0), r * .82, h, .01, r), cyl((0, 0, .008), r * .82 - .007, h, .006, r - .007)); K.add(uni(o, cut(tor((handle * (r + .008), 0, 0), h * .62, .0075, 1), cyl((0, 0, 0), r * .8, h, .01, r * .98)), k=.006) if handle else o, (lambda P: np.where((np.abs(P[:, 2]) < h * .28)[:, None], rgb(band), rgb(col))) if band else col, 'ceramic', .005)
    if drink: K.add(cyl((0, 0, h * .60), r * .90, .004, .002), drink, 'gloss', .006)
    return K
def shelf(N, x, z, w, col='#c99a68', y=None):
    y = D1 if y is None else y; slab(N, (x, y - .10, z), (w, .10, .014), col, 'wood'); [slab(N, (x + s * w * .8, y - .06, z - .05), (.012, .05, .04), col, 'wood') for s in (-1, 1)]
def light(warm=1., key=48, fill=20, window_at=None, wp=10, wcol=(.55, .68, 1)):
    area((-.70, -1.4, 1.45), (.1, .3, .5), .50, key * .42, (1, .92, .80)); area((0, .05, H - .02), (0, .22, 0), .9, key * .34, (1, .89, .74)); area((1.5, -3.2, 1.4), (0, .3, .6), 1.5, fill * 1.4, (.90, .94, 1)); 
    if window_at: x, z = window_at; area((x, D1 - .10, z), (0, -.4, .4), .5, wp, wcol, 'SQUARE')
    world('#6f7fa8', .25)
