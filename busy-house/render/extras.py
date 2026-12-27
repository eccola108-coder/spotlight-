"""python3 extras.py house out.png w spp | dial out_dir w spp k k k …"""
import sys, time; import scenes; from scenes2 import *
from kit import *
T = time.time(); what, out, w, spp = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); clean()
if what == 'house':
    CW, CZ = 8.6, 6.1; setup(w, round(w * CZ / CW), spp); SC.render.film_transparent = True; SC.render.image_settings.color_mode = 'RGBA'; q = house(); camera(z=2.4, dist=40, w=CW, cz=CZ / 2 - .02); place_all(); D = 40 / (40 - .55 - .30 + .55); print('front plane scale', CW, CZ, q); shoot(out)
else:
    setup(w, w, spp); SC.render.film_transparent = True; SC.render.image_settings.color_mode = 'RGBA'; pose = dial(); o = camera(z=0, dist=5, w=1.72, cz=0)
    for k in map(int, sys.argv[5:]): pose(k); place_all(); shoot('%s/dial%02d.png' % (out, k))
print(what, 'total %.1f' % (time.time() - T))
