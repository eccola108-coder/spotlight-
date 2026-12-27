"""rose_petal_tex - the complete petal texture set of the pale dusty-pink rose, made from zero (no pictures used).

    nice -n 10 /home/user/of-work/venv/bin/python textures/rose_petal_tex.py            # everything, incl. the Blender bake
    ... rose_petal_tex.py --draft                                                       # analytic normal instead of the bake (fast)

Output: /home/user/of-work/build/tex/
  rose_petal_front.png  rose_petal_back.png   sRGB albedo, no light painted in
  rose_petal_normal.png                       OpenGL tangent normal of the flat petal seen from the FRONT (baked in Cycles)
  rose_petal_orm.png                          R cavity * AO, G roughness, B thickness for light passing through (0 thin .. 1 thick)
  rose_petal_height.png                       16 bit, mm = (v - .5) * 1.2
  petal_detail_normal.png petal_detail_height.png   512 px = 6 mm, tileable velvet; 8 bit height, mm = (v - .5) * DETAIL_MM
Layout: atlas 2x2 of CONTRACT.md, tile = 50 mm, 1024 px. The work is done at 2048 px per tile (24 micron) and averaged down.
On the BACK of a petal the same normal map is used: the surface is the same sheet, so in the frame (dP/du, dP/dv, back normal) x and y change sign.
"""
import sys, os, time
from petal_common import *
from petalnet import ROSE

RES, HR = 2048, 1.2            # work pixels per tile; height range in mm
DETAIL_MM = .12

# ---------- one entry per outline: what makes the petals different
# crumple: centres (x, y, radius mm, strength) of the crumpled places; the rest of the blade stays almost taut
# creases: (start mm, length mm, turn rad, kink rad, depth mm, half width mm, stain 0..1)
VAR = [
    dict(seed=11, n_main=9,  crumple=[(13.5, 35, 9.5, 1.), (-8, 43, 6, .5)], amp=1.0, pleat=1.0, blush=.00, side=.05,  rim=1.00, stain=(.505, .75, .8), specks=4,
         creases=[((9.5, 27), 17, -.10, .28, .12, 1.3, .8), ((-9, 17), 24, .10, .10, .16, 2.3, 0), ((-15, 31), 9, .25, .25, .06, .9, 0)]),
    dict(seed=22, n_main=8,  crumple=[(-14.5, 33, 9, 1.), (4, 42, 5, .45)], amp=.85, pleat=1.25, blush=.05, side=-.08, rim=.85, stain=(.33, .9, .6), specks=2,
         creases=[((-6, 24), 20, .06, .22, .13, 1.5, .5), ((7, 15), 26, -.08, .10, .15, 2.6, 0)]),
    dict(seed=33, n_main=10, crumple=[(16, 30, 8, 1.), (-12, 41, 7.5, .8)], amp=1.1, pleat=.9, blush=-.05, side=.09,  rim=1.15, stain=None, specks=5,
         creases=[((12, 30), 12, -.15, .30, .10, 1.0, .8), ((-15.5, 27), 13, .10, .25, .10, 1.2, .5), ((1, 20), 25, .06, .09, .14, 2.4, 0)]),
    dict(seed=44, n_main=7,  crumple=[(9, 39, 7.5, .9)], amp=.8, pleat=1.1, blush=.10, side=-.04, rim=1.1, stain=(.498, 1.0, .9), specks=2,
         creases=[((3.5, 28), 15, .05, .22, .09, 1.2, 0), ((-7, 16), 24, .05, .10, .13, 2.2, 0)]),
]
# colour along the pigment coordinate u; YU maps the height in the tile to u: yellow-green < .10, cream-gold to .28, then blush
YU = ([0, .05, .10, .19, .28, .42, .65, .97], [0, .08, .16, .26, .365, .465, .585, .69])
FRONT = [(0., '#D3CB8A'), (.08, '#E3D79B'), (.16, '#EEDEAA'), (.26, '#F1DFBA'), (.37, '#F2D8C5'), (.50, '#EFCCC3'), (.66, '#E9BEB9'), (.84, '#DFAAA9'), (1., '#D2949B')]
BACK  = [(0., '#CDC888'), (.08, '#DCD49C'), (.16, '#E9DDB1'), (.26, '#EDDFC4'), (.38, '#EFDACB'), (.52, '#EDCFC8'), (.68, '#E9C4BF'), (.86, '#E0B1AF'), (1., '#D49CA1')]

def make_variant(k, log=print):
    numba.set_num_threads(1); cv2.setNumThreads(1)
    p = VAR[k]; rng = np.random.default_rng(p['seed']); t = Tile(ROSE, k, RES); px = t.px
    Y = t.y/t.mm; sd = np.maximum(t.sd, 0); x, y = t.x, t.y
    n = lambda mm_, **a: noise_lo(RES, mm_/px, rng, **a)                       # smooth noise with features of mm_ mm
    free = smooth(.16, .34, Y)                                                 # 1 where the edge is a free rim, 0 at the claw
    outer = smooth(17, 3, sd)*smooth(.30, .62, Y)                              # outer third
    F = t.dir

    # ---------------- veins
    V = grow_veins(t, rng, n_main=p['n_main'])
    fine = raster_veins(t, V, 1.0, .035, lambda r: .30+4.2*np.minimum(r, .09)); wide = raster_veins(t, V, 2.0, .16, lambda r: .22+5.5*np.minimum(r, .09))
    dv = vein_distance(t, V)

    # ---------------- relief, mm, + towards the front
    def place(seed_mm):                                                        # irregular patches 0..1, each scale of folds has its own
        q = .13*n(seed_mm)+.13*n(seed_mm*.45); c = sum(a*np.exp(-(((x-u)**2+(y-v)**2)/r**2)**1.2) for u, v, r, a in p['crumple'])
        return smooth(.10, 1.02, outer*(.26+1.5*q)+.72*c*(1+2.2*q))*smooth(.12, .34, Y)
    g0, g1, g2 = place(9), place(8), place(6.5); d_ = lambda g: np.clip(g*1.1, .03, 1)
    w0 = crumple(wrinkles(t, rng, (2.2, 4.6), (1.3, 2.4), per_mm2=.40, spread=.18, density=d_(g0), bend=.12, snake=.18, div=4), .40)*blur(g0, .8/px)
    w1 = crumple(wrinkles(t, rng, (.85, 1.9), (1.8, 3.8), per_mm2=1.5, spread=.15, density=d_(g1), bend=.07, snake=.24, div=2), .45)*blur(g1, .5/px)
    w2 = crumple(wrinkles(t, rng, (.40, 1.0), (1.8, 4.0), per_mm2=2.2, spread=.22, density=d_(g2), bend=.06, snake=.25), .35)*blur(g2, .4/px)
    big = wrinkles(t, rng, (5., 11.), (1.2, 2.2), width=.8, per_mm2=.12, spread=.10, density=np.clip(.35+free, 0, 1), div=8)                # pleats
    h = p['pleat']*.040*big*smooth(.05, .35, Y) + p['amp']*(.027*w0+.0165*w1+.0040*w2)
    h += .030*n(7.)*free + .006*n(2.6)*outer                                    # soft dents
    puff = (1-np.exp(-(dv/.30)**1.5)); h += .0055*blur(puff, .08/px)*smooth(.05, .3, Y)*(.4+.6*g1) - (.015*wide+.0075*fine)*(1-.35*g1)
    # epidermal files: silky lengthwise striation 0.12-0.4 mm, the grain that tells a petal from skin
    f1 = lic(t, noise(RES, .24/px, rng), 1.5, 1, .06, rng); f2 = lic(t, noise(RES, .10/px, rng), .7, 1, .08, rng)
    h += (.0021*f1+.0007*f2)*np.clip(.85+.5*n(6.), .2, 1.7)*smooth(.03, .30, Y)
    # rim: small rolled lip, gone in places, with short puckers
    li = np.clip(.55+.5*n(5.), .08, 1.4); lw = .42*np.clip(1+.35*n(3.), .5, 1.6)
    h += free*(.034*li*np.exp(-((sd-lw)/.27)**2)-.026*li*smooth(.36, 0, sd))
    h += free*.008*np.exp(-sd/1.3)*smooth(-.4, 1.2, n(6))*wrinkles(t, rng, (1.1, 2.6), (.8, 1.4), per_mm2=.9, spread=.12, density=np.clip(np.exp(-sd/1.8), .02, 1), div=2)
    # long creases
    cl = np.zeros_like(h); fold = np.zeros_like(h)
    for (st, L, turn, kink, dep, w, stain) in p['creases']:
        f, c, s = crease(t, path(t, rng, st, L, turn, kink), w, soft=.05+(.40*w if stain == 0 else .03))
        h += -dep*f*(1+.55*np.tanh(s/w)) ; fold = np.maximum(fold, f); cl = np.maximum(cl, c*(stain*np.clip(.55+.6*n(2.), 0, 1)))
    # flaws
    dry = np.zeros_like(h)                                                      # one tiny dry spot on the rim
    if p['stain']:
        c, r, a = p['stain']; q = t.outline[int(c*4000)]; dry = a*smooth(1.1, .25, np.hypot(x-q[0], y-q[1])/r+.25*n(.9)+.10*n(.35))
        h += dry*.01*(n(.8)*.6+.5*n(.45))
    O = t.outline; nick = np.zeros_like(h)
    for (c, wid, dep) in ROSE.variants[k]['nicks']:
        q = O[int(c*4000)]; nick = np.maximum(nick, np.exp(-np.hypot(x-q[0], y-q[1])/(.45+22*dep)))
    h -= .025*nick*free
    h = np.clip(t.extend(h, .02), -HR/2, HR/2).astype(np.float32)

    # ---------------- curvature
    cav = cavity(h, [.12/px, .35/px, .9/px], [1., 1., .6]); s = np.std(cav[t.sd > .5])
    val = np.clip(cav/(2.6*s), 0, 1); top = np.clip(-cav/(2.6*s), 0, 1)

    # ---------------- pigment
    wn = rng.standard_normal((RES, RES)).astype(np.float32)
    s_f = lic(t, blur(wn, 1.2), 1.6, 2, .10, rng); s_m = lic(t, noise(RES, .55/px, rng), 4.0, 4, .12, rng); s_b = lic(t, n(2.2), 9., 4, .10, rng)
    mott = n(11)*.6+n(5)*.4; mott2 = n(1.8)
    def pigment(back):
        u = np.interp(Y, *YU)
        w = smooth(.14, .42, Y); shy = .75+.25*n(7.)
        u = u+w*(p['blush']+p['side']*x/22)
        u = u+w*(.21 if not back else .13)*np.exp(-t.sd.clip(0)/4.2)*free*np.clip(shy, .35, 1.4)      # blush towards the rim
        st = (.024*s_b+.022*s_m+.030*s_f)*(.25+.75*w)*(.7+.6*smooth(.45, .8, u))                       # feathered along the veins
        return np.clip(u+st*(1. if not back else .8)+w*(.040*mott+.010*mott2), 0, 1.02)
    rimw = np.clip(.50+.22*n(4.2)+.09*n(1.2), .16, 1.1)                                               # width of the dark rim in mm
    rimk = p['rim']*free*np.clip(.80+.26*n(6.5), .40, 1.)
    line = np.exp(-(sd/rimw)**2.0)*rimk; halo = np.exp(-sd/1.4)*rimk
    ghost = smooth(.20, .03, sd)*np.clip(.55+.5*n(1.7), 0, 1)*free                                    # last cells: thin, greyish
    sp = np.zeros_like(h); spw = np.zeros_like(h)
    for q in t.scatter(rng, p['specks'], np.clip(.25+outer, 0, 1), .8):
        r = rng.uniform(.045, .11); el = rng.uniform(.3, .6); d = t.at(F, q)[0]; a = np.arctan2(d[1], d[0])+rng.normal(0, .5);   # along the veins
        dx, dy = x-q[0], y-q[1]; u = dx*np.cos(a)+dy*np.sin(a); v = dy*np.cos(a)-dx*np.sin(a)
        g = np.hypot(u, v/el)/r; sp = np.maximum(sp, rng.uniform(.25, .7)*np.exp(-g**2.0)); spw = np.maximum(spw, .35*np.exp(-(g/3.2)**2))

    def paint(back):
        C = oklab_ramp(pigment(back), BACK if back else FRONT); a = .0 if not back else 1.
        v_, t_ = (val, top) if not back else (top, val)                        # valleys of the back are crests of the front
        C = mixlab(C, '#D08A8C', free*(.10*v_*(1-.35*a)))                      # folds: only a hint of denser colour, the light does the rest
        C[..., 0] += (.004*t_-.005*v_)*free
        C = mixlab(C, '#F4DCD2', (.08 if not back else .06)*wide*smooth(.15, .4, Y)*(1+.3*s_f).clip(0, 2))   # veins carry less pigment
        C = mixlab(C, '#CB9190', .11*fine*smooth(.40, .75, Y))
        C = mixlab(C, '#D3D29A', (.14+.16*a)*wide*smooth(.30, .06, Y))         # greener veins in the claw
        if back:
            m = np.exp(-(x/(1.1+2.4*smooth(.7, .0, Y)))**2)*smooth(.74, .20, Y)
            C = mixlab(C, '#E6DDB6', .34*m*(1+.25*s_b).clip(0, 1.6))           # faint green-cream midline
        C = mixlab(C, '#D78F98', halo*(.36-.12*a)); C = mixlab(C, '#C76A7E', line*(.90-.28*a)*(1+.10*s_f).clip(0, 1.2))
        C = mixlab(C, '#DDBFB9', .50*ghost)
        C = mixlab(C, '#CFA089', .26*cl*(1-.3*a))                              # stained crease
        C = mixlab(C, '#DDB49C', .60*dry); C = mixlab(C, '#C79A7C', .35*smooth(.6, 1., dry))
        C = mixlab(C, '#CF9488', .28*nick*free)
        C = mixlab(C, '#D8A198', .7*spw*(1-.4*a)); C = mixlab(C, '#B07A6C', .65*sp*(1-.5*a))
        C[..., 0] *= 1+.0045*s_f+.004*blur(wn, .9)/.31                                # grain of the cells
        return lab2lin(t.extend(C, .06)).astype(np.float32)
    front, back = paint(False), paint(True)

    # ---------------- roughness and thickness
    claw = smooth(.30, .02, Y)
    rough = .635+.022*mott+.014*n(1.4)+.012*s_f-.055*top+.030*val-.055*halo-.05*fold-.05*claw+.06*dry-.03*fine
    thick = (.50+.22*claw+.045*mott+.022*s_m+.02*s_f)*(.16+.84*np.maximum(smooth(0, 1.7, sd), 1-free))
    thick = thick+(.21*wide+.14*fine)*(.35+.65*smooth(0, 1.5, sd))+.05*val-.05*top+.10*dry+.06*fold-.10*sp
    rough = np.clip(t.extend(rough, .02), .50, .78); thick = np.clip(t.extend(thick, .02), .04, 1)
    log(f'variant {k}: {len(V["w0"])} vein segments, relief std {h[t.sd > .5].std()*1000:.0f} um, slope p50/p95 {np.percentile(slope(h, px)[t.sd > .5], [50, 95]).round(3)}')
    r = RES//2
    return dict(h=h, val=shrink(t.extend(val, .02), r), front=shrink(front, r), back=shrink(back, r), rough=shrink(rough, r), thick=shrink(thick, r), veins=shrink(wide*t.mask, r), mask=shrink(t.mask, r))

def slope(h, px): gy, gx = np.gradient(blur(h, 1.)); return np.hypot(gx, gy)/px

def detail(out, res=512, mm=6., seed=5, log=print):
    """velvet: rounded papillae about 50 micron wide in loose rows, on fine crinkles 0.15-0.6 mm. Tileable. y = along the veins"""
    rng = np.random.default_rng(seed); S = 2; R = res*S; px = mm/R
    # cells: jittered hexagonal rows, slightly longer along the vein; torus distance by tiling the points 3x3
    nx = 128; ny = 104; gx, gy = np.meshgrid((np.arange(nx)+.5)/nx, (np.arange(ny)+.5)/ny); gx = gx+(np.arange(ny)[:, None] % 2)*.5/nx
    P = np.c_[gx.ravel(), gy.ravel()]; P[:, 0] += rng.normal(0, .23/nx, len(P)); P[:, 1] += rng.normal(0, .20/ny, len(P)); P = (P % 1)*mm
    lo = [noise(R, s/px, rng) for s in (.55, .9)]                                 # the rows wander
    c = (np.arange(R)+.5)*px; X, Y = np.meshgrid(c, c); an = .8
    pts = np.concatenate([P+[i*mm, j*mm] for i in (-1, 0, 1) for j in (-1, 0, 1)]); keep = (np.abs(pts-mm/2) < mm/2+.4).all(1); idx = np.tile(np.arange(len(P)), 9)[keep]; pts = pts[keep]
    d, i = cKDTree(pts*[1, an]).query(np.c_[(X+.022*lo[0]).ravel(), ((Y+.022*lo[1])*an).ravel()], k=2)
    a = rng.uniform(.65, 1.25, len(P))[idx][i[:, 0]].reshape(R, R); e = ((d[:, 1]-d[:, 0])/.030).reshape(R, R).clip(0, 1)
    cell = a*(1-(1-e)**2)                                                         # domes with narrow gaps
    # crinkles: oriented Gabor noise on the torus
    def g(l0, l1, n, sp, ml=2.):
        o = np.zeros((R, R), np.float32); L = np.exp(rng.uniform(np.log(l0), np.log(l1), n)); th = np.pi/2+rng.normal(0, sp, n); sl = L*rng.uniform(1., ml, n)
        import petal_common as pc
        pc._gabor(o, rng.uniform(-mm/2, mm/2, n), rng.uniform(0, mm, n), np.cos(th), np.sin(th), L, sl, L*.6, rng.uniform(0, 6.28, n), rng.uniform(.5, 1.3, n)*(L/l1), rng.normal(0, .06, n), rng.normal(0, .2, n)*L, mm, px, True)
        return crumple(o/o.std(), .3)
    c1, c2 = g(.28, .62, 620, .19, 4.), g(.15, .32, 2800, .28, 3.6); pa = np.clip(1+.16*noise(R, 1.0/px, rng), .6, 1.4)   # stronger and weaker places
    h = (.0036*c1+.0019*c2)*pa+.0060*ndi.gaussian_filter(cell, .9, mode='wrap')
    h -= ndi.gaussian_filter(h, .34/px, mode='wrap')                              # nothing wider than the crinkles: the 6 mm repeat must not show
    h -= h.mean(); N = normal_from_height(h, px, True).reshape(res, S, res, S, 3).mean((1, 3)); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    H = h.reshape(res, S, res, S).mean((1, 3)); sl = np.degrees(np.arccos(N[..., 2])); log(f'detail: slope mean {sl.mean():.1f} deg, p95 {np.percentile(sl, 95):.1f} deg, height {H.min()*1000:.0f}..{H.max()*1000:.0f} um')
    save8(out+'/petal_detail_normal.png', N*.5+.5); save8(out+'/petal_detail_height.png', H/DETAIL_MM+.5)

def main(draft=False):
    os.makedirs(OUT, exist_ok=True); t0 = time.time(); 
    from multiprocessing import get_context
    with get_context('spawn').Pool(2) as pool: T = pool.map(make_variant, range(4), 1)
    print(f'painted in {time.time()-t0:.0f} s')
    A = {n: pack_atlas([v[n] for v in T]) for n in ('front', 'back', 'val', 'rough', 'thick', 'veins', 'mask')}
    H = pack_atlas([shrink(v['h'], RES//2) for v in T]); os.makedirs(OUT+'/work', exist_ok=True)
    np.savez(OUT+'/work/rose_petal_work.npz', h=np.stack([v['h'] for v in T]), val=A['val'], rough=A['rough'], thick=A['thick'], mask=A['mask'], veins=A['veins'])
    save8(OUT+'/rose_petal_front.png', lin2srgb(A['front'])); save8(OUT+'/rose_petal_back.png', lin2srgb(A['back'])); save16(OUT+'/rose_petal_height.png', H/HR+.5)
    detail(OUT)
    if draft:
        px = ROSE.tile*1000/1024; N = np.concatenate([np.concatenate([normal_from_height(shrink(T[2*j+i]['h'], 1024), px) for i in (0, 1)], 1) for j in (0, 1)], 0)
        save8(OUT+'/rose_petal_normal.png', N*.5+.5); save8(OUT+'/rose_petal_orm.png', np.stack([1-.18*A['val'], A['rough'], A['thick']], -1))
    else:
        sys.path.insert(0, os.path.join(HERE, '..', 'blender')); import bake_rose_petal; bake_rose_petal.main()
    print(f'done in {time.time()-t0:.0f} s')

if __name__ == '__main__': main('--draft' in sys.argv)
