"""python3 extras.py what out.png|out_dir w h spp [t…]   — the pictures that are not films: the cover, the train, the things of the games"""
import sys, time; from train import *
T = time.time(); what, out, w, h, spp = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6]); ts = [float(v) for v in sys.argv[6:]]; clean(); setup(w, h, spp); RNG.bit_generator.state = np.random.default_rng(7).bit_generator.state
def alpha(): SC.render.film_transparent = True; SC.render.image_settings.color_mode = 'RGBA'
if what in ('cover', 'coverp'):
    pose = cover(what == 'coverp'); o = camera(z=1.55, dist=7.2, w=(5.3 if what == 'cover' else 4.0), cz=(1.30 if what == 'cover' else 1.75), cx=(-.28 if what == 'cover' else .62))
    for t in ts:
        f = out if len(ts) == 1 else '%s/%02d.png' % (out, round(t * 100))
        if os.path.exists(f) and len(ts) > 1: continue
        pose(t); place_all(); shoot(f)
def pic(wu, cz, cx=0, d=20, z=None, ortho=0):
    o = camera(z=cz if z is None else z, dist=d, w=wu, cz=cz, cx=cx); o.data.sensor_fit = 'HORIZONTAL'
    if ortho: k = math.radians(ortho); o.data.type = 'ORTHO'; o.data.ortho_scale = wu; o.data.shift_y = 0; o.location = (cx, -8 * cos(k), cz + 8 * sin(k)); o.rotation_euler = (math.pi / 2 - k, 0, 0)
    place_all(); shoot(out)
def lamps(cz=.6, r=1., k=1., am=.75):
    q = r * r * k; area((-2.4 * r, -3.4 * r, cz + 2.6 * r), (0, 0, cz), 1.4 * r, 190 * q, (1, .95, .86)); area((2.8 * r, -3.6 * r, cz + .8 * r), (0, 0, cz), 2.4 * r, 90 * q, (.90, .94, 1)); area((-1.8 * r, 2.4 * r, cz + 1.8 * r), (0, 0, cz), 1.2 * r, 70 * q); area((1.8 * r, 2.4 * r, cz + 1.8 * r), (0, 0, cz), 1.2 * r, 70 * q); world('#dfe8f6', am)
if what not in ('cover', 'coverp'): alpha(); N = Node(); act()
STOP = {'car_' + k: k for k in PAINT}
if what in STOP: lamps(.8); c = carriage(N, 0, PAINT[STOP[what]][0], L=3.0, wins=(), bunt=False); pic(3.36, .755)                      # 3.36 x 1.54
if what[:4] == 'win_': lamps(0, .8); frame(N, PAINT[what[4:]][0]); pic(1.20, 0)                                            # 1.20 x .95
if what[:4] == 'bld_': lamps(0, .8, .8); blind(N, what[4:]); pic(1.0, -.0); 
if what == 'track': lamps(.2, 1.2); track(N, -2.2, 2.2, gauge=.255, stones=900); pic(1.92, -.01, ortho=17)                               # eight sleepers; build.py joins the ends
if what == 'engine':
    lamps(.8); e = engine(N, 0); D = raccoon((0, 0), .84, 0, '#c8506a'); flatcap(D, '#3f6b8f', '#345a7a'); seat(e, D, -.60, -.08, .525, 0, 11); roll(e, .35); place_all(); sill(e, D, -.44, None, .985, y=-.40); sill(e, D, None, -.82, zr=1.21, y=-.46); D.head.r = (2, 4, 16); pic(2.44, .86, .02)
if what == 'wheel': lamps(0, .5); wheel(N, (0, 0, 0), .17); pic(.36, 0)
if what == 'gift': lamps(.1, .5); G_ = gift(N, (0, 0, 0), .20, '#b8436a', '#f3d9a4', (0, 0, -16)); bow(G_, (0, -.01, .235), '#f3d9a4', .105); pic(.66, .06)
if what == 'gift2':
    lamps(.1, .5); c, rb = '#b8436a', '#f3d9a4'; K = Node(N, (0, 0, 0), (0, 0, -16)); a = .20; K.add(cut(box((0, 0, 0), (a, a, a), .010), box((0, 0, .03), (a - .014, a - .014, a), .006)), c, 'matte', .008); K.add(cut(uni(box((0, 0, 0), (a * .15, a * 1.014, a), .003), box((0, 0, 0), (a * 1.014, a * .15, a), .003)), box((0, 0, .03), (a - .014, a - .014, a), .006)), rb, 'cloth', .006); L = Node(N, (.23, -.10, -.10), (0, 58, -16)); L.add(box((0, 0, 0), (a * 1.05, a * 1.05, .030), .010), c, 'matte', .008); L.add(uni(box((0, 0, 0), (a * .16, a * 1.065, .0325), .003), box((0, 0, 0), (a * 1.065, a * .16, .0325), .003)), rb, 'cloth', .006)
    [heart(N, (x, y, z), s, q, 'gloss', (0, r_, 0)) for x, y, z, s, q, r_ in ((0, 0, .255, .095, '#c8344a', 0), (-.12, -.06, .20, .060, '#e8839a', -16), (.13, .02, .22, .066, '#e8839a', 18), (.02, -.10, .19, .050, '#f4c6cc', 6), (-.07, .02, .36, .045, '#f4c6cc', -10), (.10, 0, .37, .040, '#c8344a', 14))]; pic(.86, .08, .05)
if what[:4] == 'pal_':
    k = what[4:]; lamps(.6); f = dict(raccoon=lambda: raccoon((0, 0), 1.0, 8, '#4f86a8'), cat=lambda: cat((0, 0), 1.0, 4, '#a5466f'), bear=lambda: bear((0, 0), 1.06, 0, '#c98a3c'), beaver=lambda: beaver((0, 0), .96, -6, '#7a5a86'), mouse=lambda: mouse((0, 0), .90, -8, '#4f8f62'))[k]; P = f(); flatcap(P); up = k in ('raccoon', 'bear', 'mouse'); P.pose((.40, -.18, .60), (-.32, -.16, .30), (.8, .1, -.8), (-.6, .3, -.5)) if up else P.pose((.32, -.16, .30), (-.40, -.18, .60), (.6, .3, -.5), (-.8, .1, -.8)); rest(P.E); P.head.r = (0, 4 if up else -4, 0); pic(1.34, .60, .04)
if what == 'ring':
    lamps(0, .9); N.add(tor((0, 0, 0), .86, .055, 1), '#5f8f4e', 'leaf', .014, Fur(26000, .070, .8, (0, -1, 0), r=.0052, wild=.6, k=4)); q_ = np.random.default_rng(4); n_ = 168
    for g in range(6): N.add(uni(*[ell((rr * cos(a), -.075 - .012 * (g % 3), rr * sin(a)), (.040, .011, .082), (q_.uniform(-14, 14), -math.degrees(a) + d_, 0)) for i in range(g, n_, 6) for a in (i * TAU / n_,) for rr, d_ in ((.86 + q_.uniform(-.062, .062), q_.uniform(-50, 50)),)], k=0), ['#7fb05f', '#9cc673', '#5f9450', '#8fbf68', '#6da358', '#a9cf80'][g], 'leaf', .011)
    pic(2.04, 0)
FL = dict(fl0=('#ffffff', '#f6cf62'), fl1=('#f3a3b4', '#fff3cf'), fl2=('#c3ade6', '#fff3cf'), fl3=('#f7c95c', '#fff6de'), fl4=('#8fbfe6', '#fff3cf'))
if what in FL:
    a, b = FL[what]; lamps(0, .6); K = Node(N); K.add(uni(*[ell((.098 * cos(q), .0 + .006 * (i % 2), .098 * sin(q)), (.066, .017, .046), (0, -math.degrees(q), 0)) for i, q in enumerate(np.arange(8) * TAU / 8 + .2)], k=.006), mixc(a, (b, lambda P: ss(.10, .05, np.hypot(P[:, 0], P[:, 2])) * .5)), 'felt', .005); K.add(ell((0, -.016, 0), (.078, .022, .078)), b, 'felt', .005); pic(.36, 0)
AP = dict(red=('#c8302e',), green=('#7fae3c',), gold=('#eab03a',))
if what[:4] == 'app_': lamps(0, .5); apple(N, (0, 0, 0), .15, AP[what[4:]][0], spots=what != 'app_green'); pic(.44, .02)
if what == 'tub':
    lamps(.2, 1.1); tub(N, (0, 0, 0), .90, .24, '#b9805a', '#7fb6d6'); [setattr(o, 'hide_render', True) for k in Node.ALL for o in k.obs if o.data.materials[0] == M('jelly')]
    N.add(lambda P: both(lambda Q: np.abs(Q[:, 2] - .385 - .0035 * np.sin(np.hypot(Q[:, 0] * .55 + .15, Q[:, 1]) * 70)) - .010, lambda Q: np.hypot(Q[:, 0], Q[:, 1]) - .825)(P), '#8cc4e2', 'gloss', .010); pic(2.02, .22, z=1.75, d=7)
if what == 'rocket':
    lamps(.5, .9); K = Node(N); K.add(both(cyl((0, 0, .50), .115, .34, .010), lambda P: P[:, 1] * 0 - 1), mixc('#b8436a', ('#fbf2df', lambda P: ss(-.1, .1, np.sin((P[:, 2] * 2.6 + np.arctan2(P[:, 0], -P[:, 1]) / TAU * 1.) * TAU)))), 'gloss', .008); K.add(both(cap((0, 0, .84), (0, 0, 1.12), .165, .004), lambda P: .835 - P[:, 2], .01), '#3f4f96', 'gloss', .008); [K.add(cyl((0, 0, z), .121, .020, .008), GOLD, 'brass', .006) for z in (.20, .815)]; K.add(both(lambda Q: star3_(np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - .52], 1), .075), lambda Q: np.abs(Q[:, 1] + .118) - .014, .010), GOLD, 'brass', .005); K.add(uni(cyl((.0, .13, .20), .016, .62, .004)), '#c98f5a', 'wood', .007); K.add(uni(cyl((0, 0, .145), .075, .020, .006)), '#4a3f63', 'clay', .006); K.add(tube([(0, 0, .13), (.02, -.02, .07), (-.015, -.02, .015), (.012, -.02, -.05)], .009), '#e9dcc0', 'cloth', .005); pic(.56, .53)
if what[:5] == 'table':
    n = int(what[5:]); lamps(.5, 1.1); z = table(N, 0, 0, 1.12, .30, .44, '#fdf8ec', '#c9703f').h; act()
    def bowl(): b = Node(N, (.96, .0, z)); b.add(cut(ell((0, 0, .055), (.125, .125, .075)), ell((0, 0, .085), (.112, .112, .075))), '#4f7f86', 'ceramic', .006); [apple(b, p, .044, c) for p, c in (((-.050, -.02, .095), '#c8302e'), ((.050, -.03, .092), '#7fae3c'), ((0, .045, .10), '#eab03a'), ((.002, -.01, .150), '#c8302e'))]
    def stand(): N.add(uni(cyl((-.70, .13, z + .010), .075, .008, .004), cyl((-.70, .13, z + .10), .014, .09, .004), k=.02), '#fbf6ee', 'ceramic', .006); cake_(N, (-.70, .13, z + .18), .115, '#e8919c')
    D = [lambda: (corn(N, (-.70, -.19, z + .035), 1.10, (0, 0, 8)), corn(N, (-.64, -.11, z + .035), 1.0, (0, 0, -16))), lambda: pie(N, (.67, -.13, z), 1.20), lambda: pumpkin(N, (-1.0, .0, z + .088), .125), lambda: (candle(N, (-.44, .10, z), .22), candle(N, (.44, .10, z), .22)), bowl, lambda: [glass(N, s=1.45).__setattr__('p', (x, -.20, z)) for x in (-.40, .40)], stand, lambda: turkey(N, (0, -.02, z), 1.15)]
    [f() for f in D[:n]]; pic(2.44, .46, z=1.5, d=7)
if what == 'poster':
    lamps(.35, .8); slab(N, (0, .03, .36), (.62, .012, .50), '#c98f5a', 'wood', .010); slab(N, (0, .012, .36), (.590, .010, .470), '#fbf4e0', 'matte', .004); [slab(N, (x, -.004, z), (.040, .004, .015), '#c9583f', 'matte', .002, 1, (0, r_, 0)) for x, z, r_ in ((-.565, .805, -40), (.565, .805, 40), (-.565, -.085, 40), (.565, -.085, -40))]; N.add(both(lambda P: P[:, 2] - .03 - .024 * np.sin(P[:, 0] * 8), box((0, -.004, -.0), (.58, .008, .100), .002)), '#8fb86a', 'felt', .008); [flower(N, (x, -.018, z), s, c, '#f2c24e', (0, 0, 0), 0) for x, z, s, c in ((-.47, .0, .026, '#ffffff'), (-.33, -.045, .020, '#e88aa0'), (.30, -.05, .022, '#ffffff'), (.47, -.01, .028, '#e88aa0'))]; [heart(N, (x, -.010, z), s, c, 'felt', th=.3) for x, z, s, c in ((.40, .70, .030, '#e88aa0'), (.05, .76, .022, '#f4c6cc'))]; donkey(N, (-.03, -.035, .035), .95); pic(1.30, .36)
if what == 'tail': lamps(-.15, .5); dtail(N, s=1.16); pic(.32, -.175)
print(what, 'total %.0f' % (time.time() - T), flush=True)
