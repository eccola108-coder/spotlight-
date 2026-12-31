"""The exercise: four lanterns with the greeting, Gung Hay Fat Choy, on a golden temple wall.
base = all four dark; l1..l4 = only the light of that lantern (EXR layers, compose.py turns them into pictures)."""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cn import *

X, R, Z = [-1.62, -.54, .54, 1.62], .44, 2.62
WORDS = '恭喜发财'


def switch(m):
    """[(socket, strength)] of everything that shines in a material."""
    return m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']


def scene():
    red = mat('col', RED, .32, coat=.5)
    gold = mat('goldleaf', '#eab040', .3, .82, bump=.08, bscale=22)
    wall = mat('gwall', '#e9ab3c', .8, bump=.16, bscale=9, var=.35, color2='#d99226', vscale=1.6)
    box('wall', (12, .2, 7), (0, 1.0, 2.5), wall, 0)
    latt = mat('latt', '#7c231c', .45, coat=.3)
    pap = mat('pw', '#f0cf8c', .8, emit='#ffc265', estr=.42)
    # two round-cornered windows with a lattice behind the lanterns
    for x in (-1.08, 1.08):
        box('wf', (1.5, .16, 1.9), (x, .92, 2.02), red, .03)
        box('wp', (1.32, .05, 1.72), (x, .85, 2.02), pap, 0)
        bars('wl', [((x + c[0], .8 + c[1], 2.02 + c[2]), s) for c, s in lattice(1.34, 1.74, 1, .034, .05)], latt)
        for q in (-1, 1):
            for r in (-1, 1):
                lathe('nail', [(0, .03), (.035, .02), (.045, 0)], (x + q * .7, .83, 2.02 + r * .9), gold, 18, (pi / 2, 0, 0))
    for x in (-2.32, 0, 2.32, -4.3, 4.3):
        cyl('col', .15, 6, (x, .72, -.5), red, 40)
        for z in (2.98, 3.08):
            cyl('ring', .16, .05, (x, .72, z), gold, 40)
    box('dado', (12, .16, 1.1), (0, .93, .28), mat('dado', '#7a201b', .45, coat=.3), .02)
    bars('dr', [((0, .84, .86), (12, .06, .05))], gold, None, .008)
    for x in (-3.3, -1.16, 1.16, 3.3):
        bars('pn', [((x, .845, .28 + q * .36), (1.7, .03, .035)) for q in (-1, 1)] + [((x + q * .85, .845, .28), (.035, .03, .755)) for q in (-1, 1)], gold, None, .006)
        ring = [(x + .2 * math.cos(a), .84, .28 + .2 * math.sin(a)) for a in np.linspace(0, 2 * pi, 33)[:-1]]
        tube('rg', ring, .018, gold, cyclic=True, res=2)
        bars('rs', [((x + c[0], .84, .28 + c[2]), s) for c, s in lattice(.24, .24, 0, .012, .03)], gold)
    E = empty('E', (0, .5, 0))
    beam(9.6, 3.34, 0, E, .44, .34)
    brackets(9.6, 3.58, 0, E, .4, 1.2)
    box('rafter', (12, 1.6, .1), (0, .3, 4.02), latt, .01)
    roof(10.4, 2.6, .8, .2, (0, .75, 4.0), (0, 0, 0), None, .2, None, back=False, ridge=False)
    # twigs of plum blossom come in from both sides
    out = []
    for i, x in enumerate(X):
        o = lantern(R, 1.0, .86, tag='L%d' % i, sign=WORDS[i])
        o.location = (x, .05, Z + .28 + (.0 if i in (1, 2) else -.1))
        tube('cord', [(x, .05, o.location.z), (x, .05, 3.3)], .014, mat('rope', '#3a221c', .8), res=2)
        out.append(o)
        p = bpy.data.lights.new('in%d' % i, 'POINT')
        p.color, p.energy, p.shadow_soft_size = srgb('#ff9a45')[:3], 0, .3
        q = bpy.data.objects.new('in%d' % i, p)
        q.location = (x, -.05, Z - .1)
        q.visible_camera = False
        bpy.context.collection.objects.link(q)
    return out


def state(only=None):
    """only = None: the wall in the evening light, lanterns dark; else just the light of one lantern."""
    for i in range(4):
        on = only == i
        s = switch(MATS['silkL%d1.00' % i])
        s.default_value = 1.25 if on else 0
        bpy.data.objects['in%d' % i].data.energy = 60 if on else 0
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and not o.name.startswith('in'):
            o.hide_render = only is not None
    switch(MATS['pw']).default_value = .42 if only is None else 0
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .5 if only is None else 0


if __name__ == '__main__':
    a = sys.argv
    out, w, h, spp = a[1], int(a[2]), int(a[3]), int(a[4])      # out = folder
    t = time.time()
    reset(5)
    scene()
    world([(-1, '#a8743c'), (0, '#ffdf9e'), (1, '#ffe9bd')], .5)
    area((-3.4, -3.6, 4.6), (.2, .6, 2.2), 2.4, 300, '#ffd9a0')
    area((3.6, -2.6, 1.6), (0, .8, 2.0), 2.4, 60, '#ffb26a')
    camera((0, -5.6, 1.8), (0, .4, 2.1), 44.5, focus=(0, -.3, 2.3), fstop=5.6)
    setup(w, h, spp, .2)
    print('build', time.time() - t)
    os.makedirs(out, exist_ok=True)
    for n in (a[5].split(',') if len(a) > 5 else ['base', 'l1', 'l2', 'l3', 'l4']):
        state(None if n == 'base' else int(n[1]) - 1)
        render('%s/%s.exr' % (out, n), exr=True)
    print('all', time.time() - t)
