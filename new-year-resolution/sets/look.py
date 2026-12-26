"""python look.py <room> <out.png> [samples]: a quick picture of one room"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import rooms
reset(); rooms.ROOMS[sys.argv[1]](); sun(rooms.SUN, rooms.KEY_K, rooms.KEY_C, 9); rooms.fill(); world(rooms.AMB_C, rooms.AMB_K); q = M('#c9a67c', '#dcbf98', 'wood', .5); box((14, 9, .1), q, (0, 0, -.10)); print(len(bpy.context.scene.objects))
bpy.context.scene.render.film_transparent = False; import os
shot(sys.argv[2], (0, 0, 1.0), 0, 13, 9.0, 24, (880, 640), int(sys.argv[3]) if len(sys.argv) > 3 else 24)
