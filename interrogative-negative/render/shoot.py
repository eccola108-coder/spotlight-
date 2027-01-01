"""python shoot.py OUT_DIR names what width [samples] [threads]
names: a play | arch | curtain      what: 'all' (only the moving part of the stage) | 'still' | 'mask' (shadows for the curtain) | '0,8,16' """
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import theatre
from theatre import *
from bpy_extras.object_utils import world_to_camera_view as wcv
theatre.FONT7 = os.environ['TOY_FONT']
out, names, what, width = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
threads = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)

for n in names:
    reset()
    sc = setup(w=width, h=round(width / theatre.ASPECT), samples=samples, **CAM)
    for l, k, e in (('key', 1.45, 2.15), ('fill', 1.4, 3.0), ('rim', 1.4, 1.4)):
        l = bpy.data.objects[l]
        l.location *= k
        l.data.size *= k
        l.data.energy *= e
    bpy.data.objects['floor'].hide_render = True
    if threads:
        sc.render.threads_mode, sc.render.threads = 'FIXED', threads
    a, b = wcv(sc, sc.camera, V((-OW - .09, YF, -.01))), wcv(sc, sc.camera, V((OW + .09, YF, OH + .18)))
    hole = (a.x, a.y, b.x, b.y)                            # the opening, in parts of the picture
    json.dump([a.x, 1 - b.y, b.x, 1 - a.y], open(f'{out}/hole.json', 'w'))

    def shot(p, part=None, pct=100):
        if os.path.exists(p):
            return
        t = time.time()
        sc.render.resolution_percentage = pct
        sc.render.use_border = bool(part)
        sc.render.use_crop_to_border = bool(part)
        if part:
            sc.render.border_min_x, sc.render.border_min_y, sc.render.border_max_x, sc.render.border_max_y = part
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        print('SHOT', p, round(time.time() - t, 1), flush=True)

    if n == 'arch':
        arch()
        bpy.context.view_layer.update()
        shot(f'{out}/arch.png')
        continue
    if n == 'curtain':
        arch()
        for o in list(bpy.data.objects):
            if o.type in ('MESH', 'CURVE'):
                o.visible_camera = False
        s = curtain()
        s.build()
        for f in range(s.N) if what == 'all' else [int(x) for x in what.split(',')]:
            s.frame(f / (s.N - 1))
            bpy.context.view_layer.update()
            shot(f'{out}/curtain_{f:02d}.png', hole)
        continue
    c = getattr(theatre, n)
    s = c()
    s.build()
    T = lambda f: f / (c.N if c.MODE == 'loop' else c.N - 1)
    if what == 'mask':
        L = s.shadow()
        for o in bpy.data.objects:
            if o.type in ('MESH', 'CURVE', 'FONT') and o not in L:
                o.hide_render = True
        bpy.context.view_layer.material_override = paint('#000000', rough=1, coat=0)
        sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.max_bounces = 4, False, 0
        for f in range(c.N):
            s.frame(T(f))
            bpy.context.view_layer.update()
            shot(f'{out}/{n}_m{f:02d}.png', hole, 40)
        continue
    l, t_, r, b_ = c.box
    w, h = hole[2] - hole[0], hole[3] - hole[1]
    part = (hole[0] + l * w, hole[3] - b_ * h, hole[0] + r * w, hole[3] - t_ * h) if what == 'all' else hole
    for f in [c.STILL] if what == 'still' else range(c.N) if what == 'all' else [int(x) for x in what.split(',')]:
        s.frame(T(f))
        bpy.context.view_layer.update()
        shot(f'{out}/{n}_still.png' if what == 'still' else f'{out}/{n}_{f:02d}.png', part)
