"""python shoot.py OUT_DIR names what width [samples] [threads]
what: 'all' | 'still' | 'raw' | '0,8,16'   — 'all' renders only the moving part of the picture (the scene's box)"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people, worlds
from people import *
worlds.FONT7 = worlds.first.FONT7 = os.environ['TOY_FONT']
out, names, what, width = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
threads = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)


def light():
    """The softboxes of the first deck, made for a whole little world."""
    for n, k, e in (('key', 1.45, 1.95), ('fill', 1.4, 1.9), ('rim', 1.4, 1.7)):
        l = bpy.data.objects[n]
        l.location *= k
        l.data.size *= k
        l.data.energy *= e


for n in names:
    c = getattr(worlds, n)
    reset()
    sc = setup(w=width, h=width * 4 // 5, samples=samples, **c.cam)
    light()
    if threads:
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = threads
    s = c()
    s.build()
    T = lambda f: f / (c.N if c.MODE == 'loop' else c.N - 1)
    floor = bpy.data.objects['floor']
    floor.location.z = -.13
    toys = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and o is not floor]

    def shot(p, shadow=False, part=None):
        if os.path.exists(p):
            return
        t = time.time()
        floor.is_shadow_catcher = floor.visible_camera = shadow
        for o in toys:
            o.visible_camera = not shadow
        sc.render.resolution_percentage = 32 if shadow else 100
        sc.render.use_border = bool(part)
        sc.render.use_crop_to_border = False
        if part:
            sc.render.border_min_x, sc.render.border_max_x = part[0], part[2]
            sc.render.border_min_y, sc.render.border_max_y = 1 - part[3], 1 - part[1]
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        print('SHOT', p, round(time.time() - t, 1), flush=True)

    if what in ('raw', 'still'):
        s.frame(T(c.STILL))
        if what == 'raw':
            to_raw_wood()
            toys = [o for o in toys if not o.hide_render]
        bpy.context.view_layer.update()
        shot(f'{out}/{n}_{what}.png')
        shot(f'{out}/{n}_{what}_s.png', shadow=True)
    else:
        for f in range(c.N) if what == 'all' else [int(x) for x in what.split(',')]:
            s.frame(T(f))
            bpy.context.view_layer.update()
            shot(f'{out}/{n}_{f:02d}.png', part=c.box if what == 'all' or ',' in what else None)
