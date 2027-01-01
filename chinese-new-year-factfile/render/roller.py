"""The wooden roller at the end of the scroll: red lacquer, golden knobs, rolled silk with a golden pattern.
    python roller.py <out.png>      (128 x 960, transparent)"""
import sys, os
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'chinese-new-year', 'render')]
from cn import *

reset(2)
gold = mat('goldleaf', '#eab040', .28, .85, bump=.06, bscale=22)
red = mat('lac', '#a3201c', .22, coat=.8)
H = 15.0
for s in (-1, 1):
    K = empty('k', (0, 0, s * H / 2), (0 if s > 0 else pi, 0, 0))
    lathe('knob', [(.62, -1.02), (.66, -.98), (.66, -.86), (.5, -.8), (.46, -.66), (.62, -.5), (.66, -.34), (.55, -.16), (.3, -.06), (0, -.04)], (0, 0, 0), red, 64, parent=K, cap=False, sub=1)
    for z, r in ((-.92, .69), (-.66, .5), (-.34, .68)):
        lathe('ring', [(r - .06, z - .05), (r, z - .03), (r + .02, z), (r, z + .03), (r - .06, z + .05)], (0, 0, 0), gold, 64, parent=K, cap=False, sub=1)
# the rolled silk: even from top to bottom, so that it can be stretched
lathe('roll', [(.84, -H / 2 + 1.0), (.86, -H / 2 + 1.03), (.86, H / 2 - 1.03), (.84, H / 2 - 1.0), (.5, H / 2 - 1.0)], (0, 0, 0), mat('silk', '#8f1a18', .55, sheen=.5), 96, cap=True)
for s in (-1, 1):
    lathe('band', [(.865, s * (H / 2 - 1.3)), (.875, s * (H / 2 - 1.27)), (.875, s * (H / 2 - 1.09)), (.865, s * (H / 2 - 1.06))], (0, 0, 0), gold, 96, cap=False)
for a in (-1.0, -.32, .32, 1.0):                                          # golden stripes along it
    tube('str', [(.862 * math.sin(a), -.862 * math.cos(a), z) for z in (-H / 2 + 1.35, 0, H / 2 - 1.35)], .018, gold)
world([(-1, '#b08a6a'), (0, '#ffe6b0'), (1, '#fff0d0')], .7)
area((-5, -7, 2), (0, 0, 0), 5, 900, '#fff0d8', 16)
area((6, -4, 0), (0, 0, 0), 3, 200, '#ffb070', 16)
c = camera((0, -30, 0), (0, 0, 0), 50)
c.data.type = 'ORTHO'
c.data.ortho_scale = H + .1
setup(128, 960, 64, .1)
render(sys.argv[1], alpha=True)
