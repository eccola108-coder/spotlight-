"""python preview.py out.png who [yaw]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import guests; from guests import *; from look import *
t = time.time(); reset(k=.42); r = getattr(guests, sys.argv[2])(); (r[0] if isinstance(r, tuple) else r).done(yaw=float(sys.argv[3]) if len(sys.argv) > 3 else 0); print('built', time.time() - t)
bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.data.materials.append(mat('fl', '#cfdcd4', rough=.8))
area((-1.6, -2.2, 2.4), (0, 0, .5), 1.6, 80, '#fff2e4'); area((2.2, -1.6, 1.0), (0, 0, .5), 2.4, 24, '#ffe6d8'); area((1.2, 2.0, 2.0), (0, 0, .5), 1.0, 50, '#e6efff')
camera((0, -4, .75), (0, 0, .52), 16.5); render(sys.argv[1], 420, 520, 14, threads=1); print('done', time.time() - t)
