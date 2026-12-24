"""The wooden advent house. Usage: python cabinet.py <mode> <out.png> <width> <samples>
mode: wall (empty room) | day (shutters closed) | open (day, shutters open) | night (open, everything glows)"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
MODE, OUT, W, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
PICS = sys.argv[5] if len(sys.argv) > 5 else ''
FONT[0] = os.environ.get('NUMFONT', '')
NIGHT = MODE == 'night'; OPEN = MODE in ('open', 'night')
s = reset(); setup(SPP, .55 if MODE != 'night' else .25)
H = 20.0; WW = H*4/3                       # units covered by the frame at the facade plane (4:3)
DOORS = [(-3.15, 4.3), (0, 4.3), (3.15, 4.3), (-3.15, .95), (3.15, .95)]; DW = 2.5

# room
wall = M('#e9dccb', .92, 'plaster', bump=.22, var=.015)
box((70, .4, 50), wall, (0, 7.2, 20), bevel=0)
top = M('#c9a883', .55, 'woodx', bump=.12, scale=.55, col2='#b48f6a', coat=.08)
for i in range(9): box((70, 3.55, .5), top, (R.uniform(-3, 3), 5.6-i*3.6, -.25), bevel=.03)

ROOM = set(bpy.data.objects)
body = M('#7f9a9e', .55, 'wood', bump=.1, var=.02, coat=.12)
body2 = M('#6d898f', .6, 'wood', bump=.1, var=.02)
cream = M('#f1e6d3', .5, 'wood', bump=.07, var=.012, coat=.15)
berry = M('#9c565c', .5, 'wood', bump=.1, var=.02, coat=.15)
berry2 = M('#8d434d', .55, 'wood', bump=.1, var=.02)
brass = M('#d0a75e', .28, 'plain', metal=1)
inside = M('#5b4a41', .8, 'wood')
snow = M('#f7f5f2', .75, 'snow', bump=.35, var=.008, sss=.25)

# body with five openings
b = box((10.4, 3, 7.7), body, (0, 1.5, 3.85), bevel=.06)
cut(b, [box((DW, 5, DW), None, (x, 1.4, z+DW/2), bevel=0) for x, z in DOORS])
box((10.0, .1, 7.4), inside, (0, 2.6, 3.8), bevel=0)
box((11.2, 3.5, .34), cream, (0, 1.5, .1), bevel=.06)
box((11.0, 3.3, .22), cream, (0, 1.45, 7.72), bevel=.05)
for sx in (-1, 1): box((.42, .3, 7.3), cream, (sx*5.05, -.04, 3.9), bevel=.05)
box((10.4, .16, .2), cream, (0, -.04, 3.97), bevel=.04)

# gable + roof
gz, gt = 7.82, 11.15
prism([(-5.2, gz), (5.2, gz), (0, gt)], 2.8, body, (0, .1, 0), bevel=.03)
L_ = math.hypot(5.2, gt-gz); ang = math.degrees(math.atan2(gt-gz, 5.2))
for sx in (-1, 1):
    with G((sx*2.72, 1.35, (gz+gt)/2+.12), (0, sx*ang, 0)):
        box((L_+1.15, 3.7, .24), berry2, (0, 0, .05), bevel=.05)
        box((L_+1.3, .22, .42), cream, (-sx*.03, -1.86, .02), bevel=.05)
        # scallops along the edge
        for i in range(17): cyl(.2, .14, cream, (-(L_+.8)/2+sx*.1+.2+i*(L_+.6)/17, -1.86, -.2), (90, 0, 0), bevel=.02)
        sn = box((L_+1.2, 3.72, .3), snow, (0, 0, .3), bevel=.14, seg=5)
        sb = sn.modifiers.new('sub', 'SUBSURF'); sb.levels = sb.render_levels = 2; sb.subdivision_type = 'SIMPLE'
        for i in range(16): ball(R.uniform(.16, .3), snow, (-(L_+.4)/2+i*(L_+.4)/15, -1.8, .28), sc=(1.4, .55, .62))
cyl(.62, .16, cream, (0, -.66, gt+.12), (90, 0, 0), bevel=.05); torus(.5, .035, brass, (0, -.75, gt+.12), (90, 0, 0)); star(.36, brass, (0, -.76, gt+.12), depth=.2)
ball(.6, snow, (0, -.45, gt+.66), sc=(1.0, .5, .36))
# round attic window
torus(.78, .13, cream, (0, .06, 9.1), (90, 0, 0))
aw = E('#ffcf87', 5) if NIGHT else M('#50606a', .15, 'plain', coat=.5)
cyl(.76, .06, aw, (0, .12, 9.1), (90, 0, 0), bevel=0)
box((1.5, .08, .09), cream, (0, .02, 9.1), bevel=.02); box((.09, .08, 1.5), cream, (0, .02, 9.1), bevel=.02)
# chimney
box((.95, .95, 1.9), berry, (3.1, 1.9, 10.6), bevel=.04); box((1.15, 1.15, .24), cream, (3.1, 1.9, 11.5), bevel=.04); box((1.05, 1.05, .22), snow, (3.1, 1.9, 11.7), bevel=.1)
# star
gold = M('#e2bd72', .3, 'plain', metal=.85)
star(.72, E('#ffd486', 4) if NIGHT else gold, (0, -.45, gt+1.55), depth=.22)
cyl(.05, .6, brass, (0, -.42, gt+.9), bevel=0)

# shutters, frames, plaques
num = M('#4a3140', .5, 'plain')
def shutter(x, z, side):
    hx = x+side*DW/2; w = DW/2-.02
    with G((hx, -.1, z), (0, 0, side*102 if OPEN else 0)):
        c = -side*w/2
        box((w, .14, DW-.04), cream, (c, 0, DW/2), bevel=.03)
        for zz, hh in ((.72, 1.05), (1.86, .92)):
            box((w-.34, .1, hh), berry, (c, -.05, zz), bevel=.035)
            box((w-.56, .1, hh-.22), M('#ad6a6e', .5, 'wood', bump=.1, var=.02, coat=.15), (c, -.075, zz), bevel=.04)
            if OPEN:
                box((w-.34, .1, hh), berry, (c, .05, zz), bevel=.035)
        ball(.075, brass, (-side*(w-.13), -.16, DW/2-.02)); cyl(.03, .1, brass, (-side*(w-.13), -.1, DW/2-.02), (90, 0, 0), bevel=0)
        for zz in (.35, DW-.35): cyl(.045, .26, brass, (0, -.07, zz), bevel=.01)
for i, (x, z) in enumerate(DOORS):
    for sx in (-1, 1): box((.2, .22, DW+.36), cream, (x+sx*(DW/2+.09), -.06, z+DW/2), bevel=.035)
    box((DW+.62, .26, .2), cream, (x, -.08, z+DW+.1), bevel=.04)
    box((DW+.7, .5, .16), cream, (x, -.16, z-.1), bevel=.045)
    shutter(x, z, -1); shutter(x, z, 1)
    cyl(.34, .1, cream, (x, -.27, z+DW+.2), (90, 0, 0), bevel=.03); torus(.34, .045, brass, (x, -.32, z+DW+.2), (90, 0, 0))
    text(str(i+1), .5, num, (x, -.33, z+DW+.2), ext=.015, bevel=.006)
    if OPEN and PICS:
        im = bpy.data.images.load(f'{PICS}/s{i+1}_after.png'); m = bpy.data.materials.new('pic'); m.use_nodes = True; nt = m.node_tree
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.6 if NIGHT else 1.0
        nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Material Output'].inputs[0])
        me = mesh([(x-DW/2, .5, z), (x+DW/2, .5, z), (x+DW/2, .5, z+DW), (x-DW/2, .5, z+DW)], [(0, 1, 2, 3)])
        uv = me.uv_layers.new(); [setattr(uv.data[k], 'uv', p) for k, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
        obj(me, m, smooth=0)
        if NIGHT: lamp((x, -1.0, z+1.1), 26, '#ffc27a', .5)

# front door
box((2.5, .3, 3.5), cream, (0, -.02, 1.85), bevel=.05)
box((1.9, .2, 3.1), berry, (0, -.16, 1.72), bevel=.04)
for sx in (-1, 1):
    box((.68, .1, 1.1), berry2, (sx*.42, -.25, .95), bevel=.04)
box((1.52, .1, 1.3), berry2, (0, -.25, 2.45), bevel=.04)
ball(.09, brass, (.72, -.36, 1.65))
gm, gt2 = M('#4f6f56', .75, 'plain'), M('#9db59b', .75, 'plain')
circ = [(.46*math.cos(a*math.pi/20), -.38, 2.5+.46*math.sin(a*math.pi/20)) for a in range(41)]
garland(circ, .2, gm, 2600, .012, gt2, .16)
for k in range(9):
    a = k*.698; ball(.055, M('#a8434c', .3, 'plain', coat=.6), (.46*math.cos(a), -.55, 2.5+.46*math.sin(a)))
bow(M('#e8d3a4', .5, 'plain', sheen=.4), (0, -.62, 2.0), .8)
box((3.0, 1.0, .22), M('#d8cbb8', .7, 'woodx'), (0, -.7, .1), bevel=.05); box((3.4, 1.7, .14), M('#d8cbb8', .7, 'woodx'), (0, -1.0, .02), bevel=.05)

# garland with lights along the eaves
bulbs = ['#ffd58a', '#f2a08a', '#ffe6b8', '#a9d3cf', '#f0c1a0']
g1 = [sag((-5.3+i*2.65, -.35, 7.72), (-2.65+i*2.65, -.35, 7.72), .32, 12) for i in range(4)]
for i, p in enumerate(g1):
    garland(p, .24, gm, 1900, .012, gt2, .14)
    for k in range(6):
        q = at(p, (k+.5)/6); c = bulbs[(i*6+k) % 5]
        ball(.085, E(c, 7 if NIGHT else 1.3), (q.x, q.y-.2, q.z-.1), sc=(1, 1, 1.25))
for i in range(5): bow(berry, (-5.3+i*2.65, -.62, 7.75), .95)

# around the house
fg, ft = M('#5a7a62', .75, 'plain'), M('#e9efe8', .75, 'plain')
fir(5.2, 1.65, fg, (-8.0, 1.2, 0), 15000, ft, .2, w=.02); fir(3.4, 1.15, M('#7d9a8c', .75, 'plain'), (-6.75, -1.6, 0), 9000, ft, .2, w=.017)
fir(4.3, 1.4, M('#6b8a72', .75, 'plain'), (7.5, .8, 0), 12000, ft, .2, w=.02); fir(2.5, .9, fg, (6.5, -1.9, 0), 7000, ft, .24, w=.015)
if NIGHT:
    for (x, y, h, r) in ((-8, 1.2, 5.2, 1.65), (7.5, .8, 4.3, 1.4)):
        for k in range(26):
            u = (k+.5)/26; a = k*2.4; rr = r*(1-u)**.9+.05
            if math.sin(a) < .5: ball(.06, E(bulbs[k % 5], 8), (x+rr*math.cos(a), y+rr*math.sin(a), h*(.1+.9*u)))
gift((1.15, 1.0, .9), M('#d9b36b', .55, 'paper', bump=.03), M('#f3e8d6', .5, 'plain', sheen=.3), (-4.4, -2.6, 0), (0, 0, 14))
gift((.85, .8, 1.15), M('#8aa7a6', .55, 'paper', bump=.03), M('#a4545b', .5, 'plain', sheen=.3), (-3.35, -3.1, 0), (0, 0, -12))
gift((1.3, 1.0, .62), M('#a4545b', .55, 'paper', bump=.03), M('#e8d3a4', .5, 'plain', sheen=.3), (4.15, -2.7, 0), (0, 0, -9))
for x, y, k in ((2.75, -3.2, 1), (3.3, -3.75, .8), (-2.2, -3.6, .85), (5.4, -3.3, .9)):   # cones
    with G((x, y, .17*k), (R.uniform(60, 100), R.uniform(0, 40), R.uniform(0, 360)), k):
        for i in range(70):
            u = i/70; a = i*2.4; r_ = .2*math.sin(math.pi*(.12+.82*u)); ball(.062, M('#7a5844', .8, 'plain'), (r_*math.cos(a), r_*math.sin(a), u*.55), sc=(1.15, 1.15, .4), n=10)
for x in (-1.95, 1.95):  # lanterns by the steps
    with G((x, -1.5, 0)):
        blk = M('#3f3a44', .4, 'plain', metal=.5)
        box((.72, .72, .1), blk, (0, 0, .06)); box((.72, .72, .08), blk, (0, 0, 1.12))
        for a in (-1, 1):
            for c in (-1, 1): box((.06, .06, 1.1), blk, (a*.31, c*.31, .58), bevel=.01)
        cyl(.42, .3, blk, (0, 0, 1.3), r2=.08, n=4, rot=(0, 0, 45)); torus(.12, .025, blk, (0, 0, 1.55), (90, 0, 0), n=24)
        candle((0, 0, .1), .5, .14, light=30 if NIGHT else 5)

if MODE == 'wall':
    for o in bpy.data.objects:
        if o not in ROOM: o.hide_render = True
# light
if NIGHT:
    world('#3a4672', .22)
    area((-14, -16, 20), (0, 0, 4), (10, 10), 1300, '#8ea3dc')
    lamp((0, -.7, 9.1), 40, '#ffc27a', .5)
else:
    world('#dfe6ee', .62)
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.3; sun.angle = math.radians(1.6); sun.color = lin('#ffe2bd')[:3]
    so = bpy.data.objects.new('s', sun); s.collection.objects.link(so)
    so.rotation_euler = (Vector((9, 16, -10.5))).to_track_quat('-Z', 'Y').to_euler()
    # window bars throw a soft grid on the wall
    with G((-9-5, -28, 26), (0, 0, 0)):
        inv = M('#000000', 1, 'plain')
        bars = [box((.8, .2, 60), inv, (i*9.5, 0, 0), bevel=0) for i in range(-3, 5)]+[box((90, .2, .8), inv, (0, 0, i*9.5), bevel=0) for i in range(-3, 4)]
        for o in bars: o.visible_camera = o.visible_glossy = o.visible_diffuse = False
    area((-16, -18, 14), (0, 0, 5), (12, 12), 700, '#fff3e2')
CX, CZ = -5.0, 5.6
camera((0, -45, 7), WW, 45, (CX, CZ), (W, int(W*3/4)))
shoot(OUT)
