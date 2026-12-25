"""python cafe.py out.png w h tony,sam fov x [sign x,z,w] [samples] [threads] : the café.  Same camera and places as before, so the words on the pages stay where they were."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from cast import *; from look import *; import look
out, W, HH, who, fov, TX, sign, n, th = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [x for x in sys.argv[4].split(',') if x != '-'], float(sys.argv[5]), float(sys.argv[6]), [float(x) for x in sys.argv[7].split(',')], int(sys.argv[8]), int(sys.argv[9]); t0 = time.time(); port = HH > W; s = reset('#f3e6d6', .42); TOP, WALL, RAIL = .66, 1.55, .80; duo = len(who) > 1
def tex(name, col, col2, sc, rough, stretch=(1, 1, 1), detail=4, bump=0, sheen=0):
    m = mat(name, col, rough=rough, sheen=sheen); N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); t = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; x = N.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = detail; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*lin(col), 1); r.color_ramp.elements[1].color = (*lin(col2), 1); g = N.new('ShaderNodeNewGeometry'); L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], x.inputs['Vector']); L.new(x.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    if bump: bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .003; L.new(x.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def box(c, h, m, r=.006, rz=0): bpy.ops.mesh.primitive_cube_add(size=2, location=c, rotation=(0, 0, rz)); o = bpy.context.object; o.scale = h; bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m); b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 3; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
wall = mat('wall', '#ead9c2', rough=.92, spec=.2, bump=('noise', 60, .06, .002)); box((0, WALL + .05, 1.6), (6, .05, 1.8), wall); green = tex('green', '#8fa892', '#86a08a', 7, .55, (9, 9, 1.2), bump=.05)
for i in range(-19, 20): box((i * .30 + .08, WALL - .02, RAIL - .60), (.1465, .025, .60), green, .007)
box((0, WALL - .055, RAIL), (6, .055, .0275), green, .012); box((0, WALL - .035, RAIL - .045), (6, .037, .016), green, .008)
if sign[0] < 8:
    from PIL import Image, ImageDraw, ImageFont
    from fontTools.ttLib import TTFont
    f = TTFont(os.path.dirname(os.path.abspath(__file__)) + '/../../musical-statues/node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2'); f.flavor = None; tt = out + '.ttf'; f.save(tt); im = Image.new('RGB', (1024, 560), '#4e6a5b'); d = ImageDraw.Draw(im); d.rounded_rectangle((36, 36, 988, 524), 60, outline='#efdfbe', width=10); d.text((512, 288), 'CAFÉ', font=ImageFont.truetype(tt, 250), fill='#f8ecd0', anchor='mm'); os.remove(tt); pn = out + '.sign.png'; im.save(pn)
    x, z, w = sign; h = w * .547; box((x, WALL - .025, z), (w / 2 + .018, .025, h / 2 + .018), tex('wood', '#b98a58', '#a67846', 12, .5, (1, 1, 9)), .02); m = mat('sign', '#ffffff', rough=.5); N, L = m.node_tree.nodes, m.node_tree.links; ti = N.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(pn); ti.image.pack(); L.new(ti.outputs[0], next(n for n in N if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']); bpy.ops.mesh.primitive_plane_add(size=1, location=(x, WALL - .0515, z), rotation=(np.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (w, h, 1); o.data.materials.append(m); os.remove(pn)
# the table: a linen cloth
g = 260; X, Y = np.meshgrid(np.linspace(-4.5, 4.5, g), np.linspace(-3.6, -.18, g), indexing='ij'); Z = TOP + .0014 * np.sin(X * 3.1 + 1.3 * np.sin(Y * 2.2)) + .0008 * np.sin(Y * 5.3 + X * 1.7); i, j = np.meshgrid(np.arange(g - 1), np.arange(g - 1), indexing='ij'); q = lambda a, b: a * g + b
linen = mat('linen', '#f2e9dd', rough=.92, sheen=.2, spec=.2, bump=('weave', 210, .12, .0008)); raw('cloth', np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], -1).reshape(-1, 4), linen); box((0, -1.9, TOP - .030), (4.6, 1.72, .028), linen, .012); box((0, -.186, TOP - .20), (4.6, .006, .20), linen, .004)
# the boys, their chairs
K = 1.22; root = TOP - .075 * K; PX = {'tony': TX - .315, 'sam': TX + .325} if duo else {'tony': TX}
for w in who: p = {'tony': tony, 'sam': sam_seated}[w](); p.done((PX[w], .015, root), {'tony': 3 if duo else 0, 'sam': 0}[w], K)
wood = tex('chair', '#a8703f', '#93602f', 9, .42, (4, 4, 1), sheen=0)
for w in who:
    b0 = set(bpy.data.objects)
    for pts, r in (([(-.215, .0, .34), (-.222, .03, .66), (-.200, .055, .86), (-.110, .068, .955), (0, .07, .972), (.110, .068, .955), (.200, .055, .86), (.222, .03, .66), (.215, 0, .34)], .0165), ([(-.120, 0, .34), (-.125, .03, .66), (-.100, .048, .80), (0, .056, .862), (.100, .048, .80), (.125, .03, .66), (.120, 0, .34)], .0105)): P = np.array(pts); mesh('bent', tube(P, r, 8), P.min(0) - .03, P.max(0) + .03, .0045, wood, soft=.003)
    for o in set(bpy.data.objects) - b0: o.location = (PX[w], .235, 0)
# pizza on a round board, lemonade
if who:
    px, py = (TX, -.44) if duo else (TX + .03, -.44); R = .222; lathe('board', [(0, 0), (R - .008, 0), (R, .006), (R, .015), (R - .006, .021), (0, .021)], tex('board', '#c79a66', '#b58550', 5, .5, (1, 9, 1)), 128, (px, py, TOP)); k = 1.38
    for i in range(8):
        if i in ((3, 5) if duo else (4,)): continue
        a = np.radians(i * 45 + 4); y = -A(np.sin(a), np.cos(a), 0); M = np.eye(4); z = A(0, 0, 1); M[:3, :3] = np.stack([np.cross(y, z), y, z], 1) * k; M[:3, 3] = A(px, py, TOP + .030) - y * .006; slice_(M, seed=i * 3)
    if duo: a = lemonade(1.22); a.location = (PX['tony'] - .335, -.36, TOP); a.rotation_euler = (0, 0, .3); b = lemonade(1.22); b.location = (PX['sam'] + .325, -.38, TOP); b.rotation_euler = (0, 0, -.2)
    else: a = lemonade(1.22); a.location = (TX + .355, -.40, TOP); a.rotation_euler = (0, 0, -.2)
F = A(TX, 0, .95); area((-2.9, -3.4, 3.6), (.3, 0, .7), 2.2, 210, '#fff0df'); area((3.6, -3.4, 1.7), (.4, 0, .8), 3.0, 62, '#ffe6d6'); area((1.9, 1.35, 2.7), (.6, -.1, .9), 1.2, 38, '#eef2ff'); area((0, -1.2, 4.2), (.2, .4, .5), 4.0, 62, '#fff6ec')
camera((0, -4.3, 1.42), (0, -.1, .80), fov, (0, -.12 if not port else -.07), fstop=2.2, focus=(TX, -.14, .98)); print('built', round(time.time() - t0), flush=True); render(out, W, HH, n, th, exposure=float(os.environ.get('EXP', .32)), crop=[float(x) for x in os.environ['CROP'].split(',')] if 'CROP' in os.environ else None); print('done', round(time.time() - t0))
