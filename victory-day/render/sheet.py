"""People for looking at: sheet.py <out.png> <w> <h> <samples> [a|b]"""
from folk import *
reset(3)
grid('fl', 2, 2, lambda u, v: ((u - .5) * 30, (v - .3) * 30, 0), mat('fl', '#b9b2a2', .8))
a = sys.argv
if a[5] == 'a':
    E = folk((-2.0, 0, 0), .25, 1.0, top='#3a4658', haircol=WHITE, old=1, smile=.8, calm=True, hands=((-.3, -.12, .8), (.1, -.36, 1.05)), grips=((0, 0, 1), (.2, -.3, 1)), legs='#2d3340', hs=.35, eye='#5a7488', collar_='#f4f1ea', brow=.2)
    moustache(E); medals(E)
    E = folk((-1.0, 0, 0), .1, .97, top='#8a4f78', hair='bun', haircol=GREY, old=1, smile=.9, calm=True, lady=True, skirt=('#4d3a5c', '#8a4f78'), hands=((-.1, -.3, 1.0), (.1, -.3, 1.0)), legs='#333333', hs=.36)
    photo(1, parent=E, loc=(0, -.34, .92))
    soldier((0, 0, 0), 0, 1.02, hands=((-.3, -.08, .78), (.3, -.08, .78)))
    E = folk((.9, 0, 0), -.1, .78, top='#fbf7ee', hair=None, haircol=FAIR, smile=1, skirt=('#2f4f8a', '#2f4f8a'), hands=((-.12, -.3, 1.0), (.1, -.3, 1.1)), hs=.46, slim=.5, legs='#fbf7ee', shoe='#b3222a', eye='#4a7a9a')
    sidecap(E, OLIVE, FAIR); collar(E, mat('cr', '#fbf7ee', .6)); pigtails(E, FAIR)
    E = folk((1.9, 0, 0), -.3, .8, top='#fbf7ee', hair='short', haircol=RUST, smile=1, hands=((-.3, -.12, .8), (.3, -.12, .8)), hs=.45, legs='#34405a', collar_='#fbf7ee', btn=4)
    camera((0, -8.2, 1.35), (0, 0, .98), 62)
else:
    E = folk((-2.0, 0, 0), .25, .98, top='#d9838c', hair='long', haircol=CHEST, smile=1, lady=True, slim=1, skirt=('#f3e7d0', '#d9838c'), hands=((-.25, -.25, 1.0), (.1, -.36, 1.05)))
    apron(E)
    E = folk((-1.0, 0, 0), .1, .95, top='#5f8a6a', hair=None, haircol=GREY, old=1, smile=.9, calm=True, skirt=('#54607a', '#5f8a6a'), hands=((-.1, -.3, 1.0), (.1, -.3, 1.0)), hs=.37)
    kerchief(E); glasses(E)
    soldier((0, 0, 0), 0, 1.0, cap_='side', top=OLIVE, legs=OLIVE, hands=((-.3, -.08, .78), (.3, -.08, .78)))
    E = folk((1.0, 0, 0), -.1, 1.03, top='#4f7fa8', hair='short', haircol=BROWN, smile=.9, hs=.33, hands=((-.3, -.12, .8), (.3, -.12, .8)), legs='#3a3f4c', collar_='#f4f1ea', btn=4)
    E = folk((2.0, 0, 0), -.3, .74, top='#e3a13c', hair='buns', haircol=CHEST, smile=1, hands=((-.3, -.12, .8), (.3, -.12, .8)), hs=.46, slim=.5, skirt=('#e3a13c', '#fbf7ee'), legs='#fbf7ee')
    camera((0, -8.2, 1.35), (0, 0, .98), 62)
world([(-1, '#b0a890'), (0, '#ffeed0'), (.3, '#dce8f4'), (1, '#9cc4ea')], .6)
sun((.5, .8, -.62), 3.0, '#fff0d8', 4)
area((-3.5, -5, 4.5), (0, 0, 1), 3, 200, '#fff2e0')
setup(int(a[2]), int(a[3]), int(a[4]), .1)
render(a[1])
