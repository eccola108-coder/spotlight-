"""python shoot.py OUT_DIR names frames|still|raw width [samples] [threads]   frames: 'all', 'still' or '0,8,16'"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toy, scenes
from toy import *
scenes.FONT7 = os.environ['TOY_FONT']
out, names, what, width = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
threads = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)
for n in names:
    c = getattr(scenes, n)
    reset()
    sc = setup(w=width, h=width * 4 // 5, samples=samples, **c.cam)
    if threads:
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = threads
    s = c()
    s.build()
    raw = what.startswith('raw')
    fr = range(c.N) if what == 'all' else [c.STILL] if what in ('still', 'raw') else [int(x) for x in what.replace('raw', '').split(',')]
    if raw:
        s.frame(c.STILL / (c.N if c.MODE == 'loop' else c.N - 1))
        to_raw_wood()
    for f in fr:
        p = f"{out}/{n}_{'raw' if raw else what if what == 'still' else '%02d' % f}.png"
        if os.path.exists(p):
            continue
        t = time.time()
        s.frame(f / (c.N if c.MODE == 'loop' else c.N - 1))
        bpy.context.view_layer.update()
        if what == 'all' and not raw:
            # twice as fast: the toy alone (the floor only gives its light), then its shadow alone, small
            floor = bpy.data.objects['floor']
            toys = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and o is not floor]
            for shadow in (True, False):
                floor.is_shadow_catcher = floor.visible_camera = shadow
                for o in toys:
                    o.visible_camera = not shadow
                sc.render.resolution_percentage = 32 if shadow else 100
                sc.render.filepath = p.replace('.png', '_s.png') if shadow else p
                bpy.ops.render.render(write_still=True)
        else:
            sc.render.filepath = p
            bpy.ops.render.render(write_still=True)
        print('SHOT', p, round(time.time() - t, 1), flush=True)
