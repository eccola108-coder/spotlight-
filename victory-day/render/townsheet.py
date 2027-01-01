"""The town for looking at: townsheet.py <out.png> <w> <h> <samples> <a|b|c>"""
from town import *
reset(3)
a = sys.argv
k = a[5]
if k == 'a':
    square(-12, 12, -6, 9)
    obelisk((0, 2, 0))
    flame((0, -.4, 0), 1.3)
    statue((3.3, 1.5, 0))
    lilac((-3.2, 1.5, 0))
    lilac((-4.9, 2.2, 0), seed=3, col='w', n=70)
    birch((-6.5, 3, 0))
    flag((5.6, 1, 0), 1.7, 1.1, pole=4.2)
    flag((6.6, 1.4, 0), 1.7, 1.1, ('#b8232a',), pole=4.2, star_=True, seed=2)
    flowerbed(-2.2, 1.9, -2.6, -1.6, 90, ['#c8262e', '#f0c24a', '#e58fa4'])
    dove((1.6, .5, 4.2), (0, 0, 1.0), 1.6)
    lamp((-1.9, 1, 0))
    balloon((5.3, -.6, 2.2)); balloon((5.7, -.5, 2.5), col='#f3c24a')
    camera((0, -13, 2.6), (0, 0, 2.6), 38)
elif k == 'b':
    add('g', [(-40, -20, -.5), (40, -20, -.5), (40, 40, -.5), (-40, 40, -.5)], [(0, 1, 2, 3)], mat('soil', '#5a7a36', .9, var=.5, vscale=2, color2='#7f9c48'))
    tower((-4, 12, 0))
    wallr(-2.2, 14, 12)
    church((5, 18, 1))
    facade((-13, 10, 0))
    facade((15, 9, 0), 6, 3, 5, '#b9cfc0')
    puff((2, 30, 14), 3); puff((-10, 32, 16), 3.4, 4)
    river(2, 11)
    roundtree((-8.6, 9, 0), 1.5, 2.6)
    camera((0, -20, 5), (0, 6, 5.6), 34)
else:
    G_ = mat('sheet', '#dfe6da', .7)
    grid('fl', 2, 2, lambda u, v: ((u - .5) * 30, (v - .3) * 30, 0), G_)
    for i, c in enumerate(('#c01f2a', '#c01f2a')):
        o = inst(carnation(c), (-.5 + .14 * i, 0, .55), (.5, .1, 0))
    bouquet(None, (-.15, 0, .3), (.3, 0, 0), 7)
    bouquet(None, (.22, 0, .3), (.3, 0, 0), 5, paper='#f2e6c8')
    for i, c in enumerate(('#c8262e', '#f0c24a', '#e58fa4')):
        inst(tulip(c), (.5 + .1 * i, 0, 0), (0, 0, i))
    lilacspray(None, (.95, 0, 0), (.1, 0, 0), 1.2)
    lilacspray(None, (-.95, 0, 0), (.1, 0, 0), 1.2, col='w')
    photo(3, loc=(-.72, .1, 0), rot=(-.1, 0, 0))
    camera((0, -3, .75), (0, 0, .3), 52)
world([(-1, '#b0a890'), (0, '#ffeed0'), (.3, '#dce8f4'), (1, '#9cc4ea')], .6)
sun((.5, .8, -.62), 3.2, '#ffeed0', 3)
setup(int(a[2]), int(a[3]), int(a[4]), .1)
render(a[1], alpha=True)
