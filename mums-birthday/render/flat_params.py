"""All sizes, colours and places of the flat, the street and the props.  Metres, Z up, camera looks towards +Y."""
import os

S = os.environ.get('MUM_S', '/tmp/claude-0/s/884561866319/scratchpad')
WORK = S + '/work/flat'
TEX = WORK + '/tex'
CACHE = WORK + '/cache'
BLEND = WORK + '/flat.blend'
FONT_DIR = S + '/work/deck/node_modules/@fontsource/fredoka/files/'
FONT = FONT_DIR + 'fredoka-latin-600-normal.woff2'
FONT_M = FONT_DIR + 'fredoka-latin-500-normal.woff2'
FONT_FALL = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'

# ---------------------------------------------------------------- colours (sRGB hex), muted but full
C = dict(
    rose='#b4506a', rose_d='#8d3a55', rose_l='#d98a98', honey='#d99a3d', honey_l='#ecc27a', teal='#3f7f83',
    teal_d='#2c5f66', teal_l='#7fb0ab', plum='#3d3552', plum_l='#6d5f86', cream='#fff6ea', cream_d='#ead9c0',
    orange='#c8703a', leaf='#6f8a4e', leaf_d='#4b6a3c', sage='#8fa287', lilac='#a99bc4', sky='#8fb2c9',
    wall='#e5b48c', wall_d='#d79f75', dado='#f2e6d3', oak='#c98f55', oak_d='#8d5a30', walnut='#7a4c2e',
    white='#f7f0e4', brass='#c79a4e', brick='#b0603f')

# paper colours used for garlands, bunting, chains, craft sheets
PAPER = ['rose', 'honey', 'teal', 'orange', 'lilac', 'rose_l', 'teal_l', 'honey_l', 'leaf']

# ---------------------------------------------------------------- living room
ROOM = dict(x0=-3.0, x1=3.0, y0=-4.4, y1=2.0, h=2.6, dado=0.82, wall_t=0.26)
WIN = dict(cx=-0.55, w=2.4, sill=0.55, top=2.14, frame=0.07, mull=0.055, panes=(0.27, 0.46, 0.27))
CAL = dict(cx=1.14, cz=1.50, w=0.42, h=0.573)                 # wall calendar
TABLE = dict(loc=(0.45, -0.25), a=0.86, b=0.54, z=0.70, drop=0.30)   # oval table, half axes
CHAIR = dict(seat=0.42, back=0.88, r=0.205)
SOFA = dict(loc=(-2.42, -0.35), L=1.95, D=0.92, seat=0.42, back=0.86, arm=0.60)   # along the left wall, faces +X
RUG = dict(loc=(0.25, -0.55), a=1.75, b=1.25)
CUP = dict(x0=1.52, x1=2.88, d=0.42, h=2.02, base_h=0.84)       # cupboard on the back wall, right
LAMP = dict(loc=(-2.52, 1.42), h=1.62)                           # floor lamp in the left corner
PENDANT = dict(loc=(0.45, -0.25), z=2.12)
STOOL = dict(h=0.30, r=0.17)

# ---------------------------------------------------------------- kitchen corner (own coordinates)
KIT = dict(x0=-1.9, x1=1.9, y1=1.5, y0=-2.8, h=2.6, top=0.86, depth=0.60, oven=(0.22, 0.60), win=(-1.15, 0.90, 1.05, 2.05))

# ---------------------------------------------------------------- street (same origin as the living room)
STREET = dict(ground=-8.6, sky_r=150.0, rows=34.0)
