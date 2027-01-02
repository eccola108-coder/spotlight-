"""python shoot.py OUT_DIR names what width [samples] [threads]
names: term,santa,five,mum,hot | tower      what: 'still' (the picture before) | 'all' or 'all:1-16' (only the part where something moves) | '0,8,16' (whole pictures) """
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pictures, theatre
from pictures import *
theatre.FONT7 = os.environ.get('TOY_FONT')
out, names, what, width = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
threads = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)
for n in names:
    reset()
    s = getattr(pictures, n)()
    sc = setup(w=width, h=round(width / getattr(s, 'aspect', ASPECT)), samples=samples, **(getattr(s, 'camera', None) or CAM))
    for l, k, e in (('key', 1.45, 2.15), ('fill', 1.4, 3.0), ('rim', 1.4, 1.4)):
        l = bpy.data.objects[l]
        l.location *= k
        l.data.size *= k
        l.data.energy *= e
    bpy.data.objects['floor'].hide_render = True
    if threads:
        sc.render.threads_mode, sc.render.threads = 'FIXED', threads

    def shot(p, part=None):
        if os.path.exists(p):
            return
        t = time.time()
        sc.render.use_border = sc.render.use_crop_to_border = bool(part)
        if part:
            sc.render.border_min_x, sc.render.border_min_y, sc.render.border_max_x, sc.render.border_max_y = part
        sc.render.filepath = p
        bpy.ops.render.render(write_still=True)
        print('SHOT', p, round(time.time() - t, 1), flush=True)

    s.build()
    if hasattr(s, 'extra'):
        s.extra(sc, out, shot, width)
    l, t_, r, b_ = s.box
    part = what.startswith('all')
    which = range(*(int(x) for x in what[4:].split('-'))) if what.startswith('all:') else range(1, s.N) if part else [0] if what == 'still' else [int(x) for x in what.split(',')]
    for f in which:
        s.frame(f)
        bpy.context.view_layer.update()
        shot(f'{out}/{n}_still.png' if what == 'still' else f'{out}/{n}_{f:02d}.png', (l, 1 - b_, r, 1 - t_) if part else None)
