"""python3 ribbon.py out.png [samples] — the stems of the daisies tied with a satin ribbon (Blender, transparent). One unit = 100 pixels of the shelf photograph, the tie is at (0,0)."""
import bpy, sys, math, numpy as np
from mathutils import Vector
out, spp = sys.argv[1], int((sys.argv[2:] or [48])[0]); R = np.random.default_rng(11); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; V = Vector
W, H, TOP = 6.4, 5.6, .75                                                       # the picture: x −3.2…3.2, z .75…−4.85
def mat(n, base, rough, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough
    for q, v in k.items(): b.inputs[q.replace('_', ' ')].default_value = v
    return m
def mesh(n, v, f, m, sub=0):
    d = bpy.data.meshes.new(n); d.from_pydata([tuple(p) for p in v], [], f); d.polygons.foreach_set('use_smooth', [True] * len(f)); d.materials.append(m); o = bpy.data.objects.new(n, d); S.collection.objects.link(o)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def spline(P, n):                                                               # smooth way through the points
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = P[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-2]])
def tube(n, P, r, m, k=14):
    P = spline(P, 14); v, f = [], []
    for i, p in enumerate(P):
        q = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; q /= np.linalg.norm(q); a = np.cross(q, [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(q, a); rr = r * (1 + .05 * math.sin(i * .55 + r * 90))
        for j in range(k): t = 2 * math.pi * j / k; rib = 1 + .035 * math.cos(5 * t); v.append(p + rr * rib * (a * math.cos(t) + b * math.sin(t)))
    f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(P) - 1) for j in range(k)]; c = len(v); v.append(P[-1]); f += [((len(P) - 1) * k + j, (len(P) - 1) * k + (j + 1) % k, c) for j in range(k)]
    return mesh(n, v, f, m)
def strip(n, P, w, m, turn, bend=.12, cut=False):                               # a flat band along a way; turn = angle of its face about the way, by position 0…1
    P = spline(P, 22); N, k, v = len(P), 9, []
    for i, p in enumerate(P):
        q = P[min(i + 1, N - 1)] - P[max(i - 1, 0)]; q /= np.linalg.norm(q); a = np.cross(q, [0, -1, 0]); a /= max(1e-6, np.linalg.norm(a)); b = np.cross(a, q); t = turn(i / (N - 1)); s = a * math.cos(t) + b * math.sin(t); u = np.cross(s, q)
        for j in range(k):
            e = j / (k - 1) * 2 - 1; slant = q * (e * .5 * w * .8) * (max(0, i / (N - 1) - .97) / .03 if cut else 0); v.append(p + s * e * w / 2 + u * bend * w * (1 - e * e) + slant)
    return mesh(n, v, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(N - 1) for j in range(k - 1)], m, 1)
# stems
for i in range(17):
    a = i * 2.39996; r = math.sqrt((i + .5) / 17); x, y = r * math.cos(a), r * math.sin(a); g = R.uniform(.85, 1.15); m = mat('stem%d' % i, (.165 * g, .262 * g * R.uniform(.95, 1.04), .030 * g), .42, Subsurface_Weight=.12, Specular_IOR_Level=.45)
    end = -R.uniform(3.0, 3.75); tube('s%d' % i, [(x * .44, y * .3, .9), (x * .38, y * .27, .3), (x * .36, y * .26, -.05), (x * .42 - y * .06, y * .28, -.9), (x * .62 - y * .16, y * .36, end * .62), (x * .86 - y * .3 + R.uniform(-.04, .04), y * .5, end)], R.uniform(.058, .072), m)
satin = mat('satin', (.85, .83, .79), .34, Anisotropic=.55, Sheen_Weight=.25, Specular_IOR_Level=.55)
# the ribbon goes three times round the stems, one tail swings out to the right, one falls down
def ring(z, tilt, r=1.0, a0=0, turns=1.0): return [(.47 * r * math.cos(t), -.36 * r * math.sin(t), z + tilt * math.cos(t)) for t in np.linspace(a0, a0 + 2 * math.pi * turns, int(12 * turns) + 1)]
strip('b1', ring(.02, .05, 1.0), .30, satin, lambda t: 0, .10); strip('b2', ring(-.13, -.07, 1.05), .30, satin, lambda t: 0, .10); strip('b3', ring(-.03, .10, 1.10), .22, satin, lambda t: 0, .14)
strip('tail1', [(-.20, -.42, -.03), (-.60, -.50, -.22), (-1.12, -.50, -.62), (-1.42, -.48, -1.14), (-1.18, -.50, -1.66), (-.52, -.62, -1.98), (.28, -.70, -2.12), (1.10, -.60, -2.02), (1.80, -.50, -1.62), (2.36, -.40, -1.14), (2.92, -.30, -.94)], .27, satin, lambda t: .10 + .75 * math.sin(t * 9.0 + 2.6), .07, True)
strip('tail2', [(-.20, -.44, -.08), (-.42, -.72, -.55), (-.72, -.98, -1.20), (-.92, -1.02, -1.90), (-.74, -.90, -2.60), (-.46, -.60, -3.26), (-.52, -.50, -3.95), (-.24, -.45, -4.60)], .27, satin, lambda t: -.15 + .95 * math.sin(t * 7.4), .07, True)
strip('knot', [(-.06, -.30, .16), (-.16, -.44, .13), (-.22, -.53, .02), (-.25, -.53, -.12), (-.22, -.44, -.24), (-.14, -.30, -.27)], .30, satin, lambda t: 0, .16)
# light from the upper left, as in the photograph
def lamp(p, e, s, c=(1, 1, 1)): d = bpy.data.lights.new('l', 'AREA'); d.energy, d.size, d.color = e, s, c; o = bpy.data.objects.new('l', d); S.collection.objects.link(o); o.location = p; o.rotation_euler = (V((0, 0, -1.8)) - V(p)).to_track_quat('-Z', 'Y').to_euler()
lamp((-5, -6, 5), 620, 2.2, (1, .95, .86)); lamp((5, -7, 1), 270, 5, (.9, .95, 1)); lamp((0, 3, 3), 120, 3); lamp((0, -8, -7), 50, 5)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (.95, .97, 1, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = .36
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = W; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (0, -20, TOP - H / 2); o.rotation_euler = (math.pi / 2, 0, 0); S.camera = o
S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.render.resolution_x, S.render.resolution_y = int(W * 200), int(H * 200); S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out; bpy.ops.render.render(write_still=True)
