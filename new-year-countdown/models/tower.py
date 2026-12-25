"""The clock tower in the middle of the town. python tower.py preview <out> [views] | import build() from bake.py
Its hands are not here: the page moves them. The numerals are cut from the lesson's own font (FONT = a .ttf made of fonts/latin.woff2)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import town
from town import *
KEY, KEYAT = (-13.0, -20.0, 15.0), (0, 0, 7.0)
FACE = (0, -1.42, 8.16, 1.12)                                  # middle of the clock and its radius
ISL = dict()

def arch(w, h, n=9): r = w/2; return [(-r, 0), (r, 0)]+[(r*math.cos(a), h-r+r*math.sin(a)) for a in [math.pi*i/n for i in range(n+1)]]
def arch_window(p, x, y, z, w=.62, h=1.05):
    prism(arch(w+.20, h+.10), .12, p.cream, (x, y-.05, z-.0), bevel=.025); prism(arch(w, h), .05, p.win, (x, y-.075, z+.0), bevel=.006)
    box((.045, .05, h-.02), p.cream, (x, y-.09, z+h/2), bevel=.01, seg=1); box((w, .05, .045), p.cream, (x, y-.09, z+h*.45), bevel=.01, seg=1); box((w+.32, .24, .09), p.cream, (x, y-.09, z-.03), bevel=.03); snowcap((x-w/2-.15, y-.10, z+.01), (x+w/2+.15, y-.10, z+.01), .20, .12, p.snow, over=.02, n=9, m=8, seed=x+z)
    garland(sag((x-w/2-.12, y-.17, z-.05), (x+w/2+.12, y-.17, z-.05), .10, 8), .05, p.pine, n=46, L=.11, w=.028)

def build():
    reset(); BULBS.clear(); p = palette(); cord = M('#3b3230', '#5a4c44', 'clay', 2); W = 2.24
    plank = [M('#b9824f', '#dfaf78', 'wood', .8), M('#b07a48', '#d6a56e', 'wood', .8), M('#c08b58', '#e6b984', 'wood', .8)]; stone = [M('#9d8f80', '#cbbdab', 'clay', .9), M('#a89a88', '#d6c9b6', 'clay', .9), M('#8f8478', '#beb2a4', 'clay', .9)]; roof = [M('#8e2a34', '#b9444c', 'wood', 1), M('#9a313b', '#c44e55', 'wood', 1)]
    with using(grp='S', w=.5): box((W+.1, W+.1, .8), stone[0], (0, 0, .4), bevel=.05)
    with using(grp='V'):                                                                                        # foot of stones
        for r in range(3):
            n = 5; q = (W+.30)/n
            for i in range(n+1):
                for ax in range(4):
                    x0 = -(W+.30)/2+(i-(.5 if r % 2 else 0))*q; x1 = x0+q; x0, x1 = max(x0, -(W+.30)/2), min(x1, (W+.30)/2)
                    if x1-x0 < .08: continue
                    with G((0, 0, 0), (0, 0, 90*ax)): o = box((x1-x0-.02, .22, .27), R.choice(stone), ((x0+x1)/2, -W/2-.06, .14+.285*r), bevel=.05, seg=2); o['tint'] = R.uniform(.88, 1.1)
    snowcap((-W/2-.2, -W/2-.10, .88), (W/2+.2, -W/2-.10, .88), .24, .12, p.snow, n=22, seed=2); [snowcap((sx*(W/2+.10), -W/2-.1, .88), (sx*(W/2+.10), W/2+.1, .88), .24, .12, p.snow, n=20, seed=3+sx) for sx in (-1, 1)]
    def wall(z0, z1, w, nm):                                                                                     # boards, standing up
        for ax in range(4):
            if ax == 2: continue
            with G((0, 0, 0), (0, 0, 90*ax)):
                n = 9; q = w/n
                for i in range(n): o = box((q-.012, .10, z1-z0), plank[(i*2+ax) % 3], (-w/2+(i+.5)*q, -w/2+.05, (z0+z1)/2), bevel=.018, seg=1, grain=2); o['tint'] = R.uniform(.9, 1.08)
    with using(grp='S', w=.75): wall(.8, 5.75, W, 'a')
    with using(grp='V'):
        for a in (-1, 1):
            for b in (-1, 1): box((.26, .26, 5.0), p.cream, (a*W/2, b*W/2, 3.25), bevel=.05, grain=2)
        for ax in range(4):
            if ax == 2: continue
            with G((0, 0, 0), (0, 0, 90*ax)):
                for z in (2.55, 4.25): box((W, .10, .16), p.cream, (0, -W/2-.02, z), bevel=.03, grain=0)
        # door
        prism(arch(.98, 1.62), .14, p.cream, (0, -W/2-.10, .82), bevel=.03); prism(arch(.78, 1.48), .06, M('#7a3a2c', '#a35a42', 'wood', 1), (0, -W/2-.13, .82), bevel=.012); [box((.02, .02, 1.3), p.dark, (x, -W/2-.135, 1.47), bevel=.004, seg=1) for x in (-.2, 0, .2)]; ball(.04, p.gold, (.26, -W/2-.17, 1.45), n=10); torus(.18, .06, p.pine[1], (0, -W/2-.17, 1.88), (90, 0, 0), 24, 8, wob=.25); bow(p.berry, (0, -W/2-.24, 1.70), .7)
        for i in range(3): box((1.5-.2*i, .28, .14), stone[i], (0, -W/2-.72+.24*i, .10+.14*i), bevel=.04)
        for ax in (0, 1, 3):
            with G((0, 0, 0), (0, 0, 90*ax)):
                arch_window(p, 0, -W/2-.02, 2.98); [arch_window(p, sx*.52, -W/2-.02, 4.62, .42, .82) for sx in (-1, 1)]
        # gallery under the clock
        box((W+.42, W+.42, .16), p.cream, (0, 0, 5.80), bevel=.05); box((W+.95, W+.95, .14), p.oak, (0, 0, 5.97), bevel=.04)
        for ax in (0, 1, 3):
            with G((0, 0, 0), (0, 0, 90*ax)):
                for i in range(5): x = -W/2+W*i/4; prism([(0, 0), (.10, 0), (.40, .30), (.40, .38), (0, .38)], .10, p.oak, (x+.05, -W/2-.02, 5.52), (0, 0, -90), bevel=.02)
                Y = -W/2-.40
                for i in range(9): x = -W/2-.36+(W+.72)*i/8; lathe([(0, 0), (.045, 0), (.03, .08), (.045, .20), (.03, .32), (.035, .42), (0, .42)], p.cream, (x, Y, 6.04), n=8)
                box((W+.95, .10, .08), p.berryw, (0, Y, 6.50), bevel=.025, grain=0); snowcap((-W/2-.42, Y, 6.54), (W/2+.42, Y, 6.54), .12, .10, p.snow, over=.02, n=26, m=8, seed=ax)
                for i in range(3): a, b = (-W/2-.40+(W+.80)*i/3, Y-.07, 6.46), (-W/2-.40+(W+.80)*(i+1)/3, Y-.07, 6.46); g_ = sag(a, b, .20, 14); garland(g_, .08, p.pine, n=120, L=.15, w=.036); string(g_, 6, .055, i+ax, None, .05); bow(p.berry, (a[0], Y-.12, 6.44), .85)
                bow(p.berry, (W/2+.40, Y-.12, 6.44), .85)
    # the head with the clock
    C = 2.62
    with using(grp='S', w=1.0): wall(6.04, 9.62, C, 'b')
    with using(grp='V'):
        for a in (-1, 1):
            for b in (-1, 1): box((.24, .24, 3.60), p.cream, (a*(C/2-.02), b*(C/2-.02), 7.83), bevel=.05, grain=2)
        box((C+.30, C+.30, .18), p.cream, (0, 0, 9.68), bevel=.05); box((C+.62, C+.62, .12), p.oak, (0, 0, 9.82), bevel=.04)
        fx, fy, fz, fr = FACE
        lathe([(fr-.02, 0), (fr+.16, 0), (fr+.20, .05), (fr+.18, .13), (fr+.08, .17), (fr+.0, .13), (fr-.03, .08), (fr-.04, .0)], p.gold, (fx, fy+.10, fz), (90, 0, 0), n=64, smooth=60); lathe([(fr+.15, 0), (fr+.27, 0), (fr+.27, .06), (fr+.15, .08)], p.berryw, (fx, fy+.12, fz), (90, 0, 0), n=64, smooth=40)
        for i in range(24): a = 6.2832*(i+.5)/24; BULBS.append((fx+(fr+.215)*math.sin(a), fy-.0, fz+(fr+.215)*math.cos(a), i % 5, .05))
    with using(grp='S', w=1.6): dial = lathe([(0, 0), (fr*.4, 0), (fr*.8, 0), (fr, 0)][::-1], M('#efe6d2', '#fdf8ea', 'clay', .5, gloss=.25, emit=.30, col='#ffe9bd'), (fx, fy+.045, fz), (90, 0, 0), n=64); dial['look'] = [0., -1., 0.]                  # a flat disc: it looks at the square
    ink = M('#4a2f2a', '#6b4636', 'clay', 1, gloss=.2); red = M('#8e2430', '#b13a44', 'clay', 1, gloss=.2)
    with using(grp='V'):
        for i in range(60):
            a = 6.2832*i/60; big = i % 5 == 0; r = fr*.925
            if big: ball(.030, p.gold, (fx+r*math.sin(a), fy+.04, fz+r*math.cos(a)), (1, .5, 1), 10)
            else: box((.012, .012, .045), ink, (fx+r*math.sin(a), fy+.038, fz+r*math.cos(a)), (0, 6*i, 0), bevel=.003, seg=1)
        fnt = os.environ.get('FONT')
        if fnt:
            f = bpy.data.fonts.load(fnt, check_existing=True)
            for i in range(1, 13):
                a = 6.2832*i/12; c = bpy.data.curves.new('n', 'FONT'); c.body = str(i); c.font = f; c.size = .40 if i % 3 else .46; c.extrude = .014; c.bevel_depth = .004; c.resolution_u = 5; o = bpy.data.objects.new('n', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = o.to_mesh().copy(); v = np.array([q.co for q in me.vertices]); mid = (v.min(0)+v.max(0))/2; bpy.data.objects.remove(o)
                for q in me.vertices: q.co = (q.co.x-mid[0], -q.co.z, q.co.y-mid[1])
                r = fr*.735; o = obj(me, red if i % 3 == 0 else ink, (fx+r*math.sin(a), fy+.030, fz+r*math.cos(a)), smooth=30)
        lathe([(0, 0), (.075, 0), (.075, .02), (.05, .05), (0, .06)], p.gold, (fx, fy-.075, fz), (90, 0, 0), n=20)
        # roof: four curved sides with shingles of snow, little gables, a star
        E_ = C/2+.40
        prof = [(1.0, 0.0), (.90, .09), (.74, .34), (.56, .78), (.38, 1.34), (.22, 1.98), (.085, 2.62)]
        def side(u, t):                                                                                         # u -1..1 along the eaves, t 0..1 up
            s = t*(len(prof)-1); i = min(int(s), len(prof)-2); q = s-i; r = prof[i][0]*(1-q)+prof[i+1][0]*q; h = prof[i][1]*(1-q)+prof[i+1][1]*q; return Vector((u*r*E_, -r*E_, 9.88+h))
        for ax in range(4):
            with G((0, 0, 0), (0, 0, 90*ax)):
                rows = 11
                for k in range(rows):
                    t0, t1 = k/rows, min(1, (k+1.35)/rows); n = max(2, round(9*(1-k/rows)**.8))
                    for i in range(n):
                        a, b = -1+2*(i+.04)/n, -1+2*(i+.96)/n; P = [[side(a+(b-a)*g, t0+(t1-t0)*s)+Vector((0, -.035*(1-s)-.01, .035*(1-s)+(-.02 if g in (0, 1) else 0)-(.05*(2*g-1)**2 if s == 0 else 0))) for s in (0, .5, 1)] for g in (0, .2, .5, .8, 1)]
                        o = grid_surface(P, roof[(i+k) % 2], smooth=60); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .035; md.offset = -1; o['tint'] = R.uniform(.88, 1.1)
                for t0, t1, a, b, sd in ((0.02, .30, -1.0, 1.0, 1), (.36, .60, -.9, .35, 2), (.66, .98, -1, 1, 3)):                     # snow on it
                    P = []
                    for i in range(27):
                        u = a+(b-a)*i/26; e = math.sqrt(max(0, 1-abs(2*i/26-1)**6)); lo = t0+.05*mn.noise(Vector((u*2.3+ax*5, sd, 0)))-.012*e; hi = t1+.07*mn.noise(Vector((u*2.9+ax*3, sd+7, 0)))
                        row = []
                        for j in range(9): s = j/8; q = side(u, max(0, lo+(hi-lo)*s)); f_ = math.sin(math.pi*min(1, s*.93+.07))**.55*e; row.append(q+Vector((0, -.055-.10*f_, .045+.11*f_-(.10*max(0, .3+mn.noise(Vector((u*5, sd, ax)))*1.4)*e if j == 0 else 0))))
                        P.append(row)
                    grid_surface(P, p.snow, smooth=180)
                for i in range(13): q = R.uniform(.10, .30); v = side(-1+2*(i+.5)/13, 0); lathe([(0, -q), (.013, -q*.6), (.030, 0), (0, .02)], p.ice, (v.x, v.y-.03, v.z-.02), n=6)
                string(sag(side(-1, 0)+Vector((0, -.10, -.06)), side(1, 0)+Vector((0, -.10, -.06)), .05, 12), 13, .055, ax, None, .03)
        for a in range(4):                                                                                       # ridges
            with G((0, 0, 0), (0, 0, 90*a)): tube([side(-1, t/12)+Vector((-.02, -.02, .05)) for t in range(13)], .065, p.oak, 8); snowcap(side(-1, .02)+Vector((-.04, -.04, .10)), side(-1, .16)+Vector((-.03, -.03, .12)), .14, .10, p.snow, n=8, m=8)
        lathe([(0, 0), (.24, 0), (.26, .08), (.12, .16), (.07, .30), (.05, .62), (0, .64)], p.gold, (0, 0, 12.44), n=18); lathe([(.10, .10), (.29, .05), (.30, .12), (.16, .22), (.08, .30)], p.snow, (0, 0, 12.46), n=18, smooth=180)
        with G((0, -.02, 13.34)): star(.36, M('#e0a545', '#ffd98a', 'clay', 1, gloss=.6, emit=1.1, col='#ffcf7a'), k=5)
        BULBS.append((0, 0, 13.34, 6, 1.1))
        # snow on the gallery, a round heap at the foot
        for a, b in (((-1.55, -1.40), (1.55, -1.40)),): snowcap((*a, 6.04), (*b, 6.04), .30, .10, p.snow, n=24, seed=8)
        for ax in (0, 1, 3):
            with G((0, 0, 0), (0, 0, 90*ax)): snowcap((-W/2-.3, -W/2-.45, -.02), (W/2+.3, -W/2-.45, -.02), .8, .24, p.snow2, n=18, seed=ax+4) if ax else [snowcap((sx*(W/2+.4), -W/2-.35, -.02), (sx*.95, -W/2-.35, -.02), .7, .24, p.snow2, n=10, seed=sx+4) for sx in (-1, 1)]
    glow(0, -W/2-.4, 3.5, 6, .9); glow(0, -W/2-.4, 5.05, 6, .8)
    with using(grp='N'):
        for x, y, z, c, s in BULBS:
            if c < 5: ball(s*.8, M(GLOW[c], None, 'clay', 1, emit=26, col=GLOW[c]), (x, y, z), n=8)
    return BULBS

def light(which):
    if which == 'sky': world('#2f4d92', 1.0)
    else: world('#000000', 0)
    if which == 'moon': sun((-.55, -.50, -.60), 4.0, '#a9c2ff', 2.2)                                            # a cool edge from behind
    if which == 'lamp':                                                                                         # lamps of the square light it from below, small ones light the clock
        for x, y in ((-3.6, -4.2), (3.6, -4.2)): area((x, y, 1.2), (0, -.8, 6.4), (.7, .7), 520, '#ffb468')
        area((-1.5, -3.1, 6.3), (0, -1.4, 8.4), (.5, .3), 34, '#ffd09a'); area((1.5, -3.1, 6.3), (0, -1.4, 8.4), (.5, .3), 34, '#ffd09a')
    if which == 'key': area(KEY, KEYAT, (3.4, 3.4), 6500, '#ffe6c6')
VIEW = {'face': ((0, -1.2, 8.35), 0, -12, 11.5), 'all': ((0, 0, 6.3), 18, -4, 30), 'side': ((0, -1, 7.6), -28, -8, 11)}

if __name__ == '__main__':
    build(); [light(k) for k in ('lamp', 'key')]; world('#2f4d92', .8); sun((-.55, -.50, -.60), 1.6, '#a9c2ff', 2.2)
    from kit import _par
    for a, L_, w_ in ((10.5*30, .56, .10), (180, .84, .07)): r = math.radians(a); box((w_, .03, L_), M('#4a2f2a'), (FACE[0]+L_*.42*math.sin(r), FACE[1]-.05, FACE[2]+L_*.42*math.cos(r)), (0, a, 0), bevel=.012, seg=1)
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['face']): t, y, q, d = VIEW[n]; shot(f'{sys.argv[2]}_{n}.png', t, y, q, d, samples=int(os.environ.get('SPP', 12)), res=(760, 680), fov=30)
