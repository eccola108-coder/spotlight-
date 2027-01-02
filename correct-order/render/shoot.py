"""python shoot.py OUT_DIR names what width [samples] [threads]
names: card,decorate,drums,loud | house | ball      what: 'still' (the quiet room) | 'all' (only the part where something moves) | '0,8,16' (whole pictures) """
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rooms, theatre
from rooms import *
from bpy_extras.object_utils import world_to_camera_view as wcv
theatre.FONT7 = os.environ.get('TOY_FONT')
out, names, what, width = sys.argv[1], sys.argv[2].split(','), sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 24
threads = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)
for n in names:
    reset()
    if n == 'ball':                                          # the ball for the house: one turn in 24 pictures side by side
        from PIL import Image
        sc = setup(w=width, h=width, samples=samples, span=.20, target=(0, 0, 0), elev=6)
        bpy.data.objects['floor'].hide_render = True
        for l in ('key', 'fill', 'rim'):
            bpy.data.objects[l].data.energy *= 1.5
        b, strip = Ball(), Image.new('RGBA', (width * 24, width))
        for i in range(24):
            b.put((0, 0, 0), i / 24 * TAU * Ball.R)
            sc.render.filepath = f'{out}/_ball.png'
            bpy.ops.render.render(write_still=True)
            strip.paste(Image.open(f'{out}/_ball.png'), (i * width, 0))
        strip.save(f'{out}/ball.png')
        os.remove(f'{out}/_ball.png')
        continue
    hs = n == 'house'
    sc = setup(w=width, h=round(width / (rooms.HASPECT if hs else rooms.ASPECT)), samples=samples, **(rooms.HCAM if hs else rooms.CAM))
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

    if hs:
        house()
        bpy.context.view_layer.update()
        pr = lambda v: (lambda a: (round(a.x, 5), round(1 - a.y, 5)))(wcv(sc, sc.camera, V(v)))
        gate, path, rb = rooms.PATH
        r = wcv(sc, sc.camera, V((rb, -.36, 1))).x - wcv(sc, sc.camera, V((0, -.36, 1))).x
        json.dump(dict(aspect=rooms.HASPECT, r=round(r, 5), gate=gate, path=[(round(t, 3), *pr(p)) for t, p in path], rooms=[(*pr((l, -.14, t)), *pr((r_, -.14, b))) for l, b, r_, t in openings()]), open(f'{out}/house.json', 'w'))
        shot(f'{out}/house.png')
        continue
    s = getattr(rooms, n)()
    s.build()
    l, t_, r, b_ = s.box
    for f in [0] if what == 'still' else range(1, s.N) if what == 'all' else [int(x) for x in what.split(',')]:
        s.frame(f)
        bpy.context.view_layer.update()
        shot(f'{out}/{n}_still.png' if what == 'still' else f'{out}/{n}_{f:02d}.png', (l, 1 - b_, r, 1 - t_) if what == 'all' else None)
