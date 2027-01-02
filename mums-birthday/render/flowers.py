"""Roses with real overlapping petals, a wrapped bunch, a vase."""
import math
import numpy as np
import materials as M
import props as P
from geo import *
from flat_params import *

R = np.random.default_rng


@M.cached
def petal(name, deep='#7d1d3c', mid='#b23e5c', rim='#d98092'):
    """velvet petal: darker at the foot, light along the lip, fine veins, light glows through. uv u 0..1 across, v 0..1 up"""
    s = M.N(name); x, y, _ = s.sep(s.uv()); d = s.math('ABSOLUTE', s.math('SUBTRACT', x, .5)); n = s.noise(s.obj(), 30, 3); t = s.attr('tone'); k = s.math('ADD', s.math('MULTIPLY', y, .85), s.math('MULTIPLY', s.math('SUBTRACT', n, .5), .22)); k = s.math('ADD', k, s.math('MULTIPLY', s.math('SUBTRACT', t, .5), .30))
    c = s.ramp(k, [(0, deep), (.45, mid), (.82, mid), (1, rim)]); v = s.noise(s.map(s.uv(), (70, 2.5, 1)), 1, 2); c = s.mix(s.math('MULTIPLY', s.rng(v, .5, .75), .22), c, deep); e = s.facing(.35); c = s.mix(s.math('MULTIPLY', s.math('POWER', e, 2), .4), c, rim); nb = s.bump(v, .18, .0006)
    return s.done(s.mixs(.28, s.pbr(s.shade(c, '#5a1a2c', .9), .55, nb, sheen=.5, sheen_r=.35, sheen_t=M.lin(rim), spec=.3, crease=False), s.transl(c, nb)))


PAL = dict(red=('#94203f', '#d24a67', '#ef9aaa'), pink=('#b0566c', '#d98c98', '#f2c4bf'), cream=('#d3a26e', '#f0d8b4', '#fdf0da'), peach=('#c46a4a', '#e6a07c', '#f6cdae'))


def rose_part(seed=0, s=1.0, open_=1.0, n=27):
    """list of petals (Part) growing from the origin along +Z; height about 5.5 cm, width about 7 cm"""
    r = R(seed); out = []; tones = []
    for i in range(n):
        t = i / (n - 1); phi = i * 2.39996 + r.uniform(-.12, .12); H = (.040 + .010 * math.sin(t * math.pi * .8)) * (1 - .10 * t) * r.uniform(.95, 1.05); wrap = 1.75 * (1 - t) ** 1.3 + .62; R1 = .0035 + .0165 * t ** .8; tilt = open_ * (.02 + .78 * t ** 1.8) + r.uniform(-.05, .05); curl = .004 + .018 * t ** 1.2 * open_
        nu, nv = (11, 10); u = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); wv = (.34 + .66 * np.sin(np.clip(V * 1.25, 0, 1) * math.pi * .5) ** .8) * np.sqrt(np.clip(1 - .86 * np.clip((V - .52) / .48, 0, 1) ** 2.6, 0, 1)); a = U * wrap * wv
        rad = R1 * (.35 + .75 * np.sin(np.clip(V * .62 + .05, 0, 1) * math.pi)) + .0015; tip = np.clip((V - .62) / .38, 0, 1); lip = .0030 * np.cos(U * math.pi * .5) ** 2 * (1 + .3 * math.sin(i)); z = V * H * (1 - .13 * np.abs(U) ** 2.4 * V) + lip * tip; rad = rad + curl * tip ** 1.7 * (1 - .15 * np.abs(U)); z = z - curl * .55 * tip ** 2.6; rad = rad + .0014 * np.sin(U * 5 + i * 2) * tip * t
        cen = R1 * .25; X = rad * np.sin(a) * (1 + .25 * t); Y = rad * np.cos(a) - cen; ct, st = math.cos(tilt), math.sin(tilt); Y2 = Y * ct + z * st + cen; Z2 = z * ct - Y * st; Y2 = Y2 + .004 * t; c, q = math.cos(phi), math.sin(phi); G = np.stack([X * c - Y2 * q, X * q + Y2 * c, Z2 + .004 * (1 - t)], -1) * s
        out.append(sheet(G[::-1], .0007 * s, uv=np.stack([U * .5 + .5, V], -1)[::-1], round_edge=True)); tones.append(r.uniform(.25, .75) + .2 * t)
    return out, tones


def _hip(g, s, mt):
    g.add(lathe([(0, -.012), (.0022, -.012), (.0040, -.008), (.0052, -.003), (.0062, .002), (.0045, .005), (0, .006)], 14, smooth=14).tf(sc=s), mt)
    for k in range(5): a = k * TAU / 5; g.add(P.orient(P.leaf_part(.026, .0075, 1.1, .2, .0006, 5, 8, 1), (math.cos(a) * .003 * s, math.sin(a) * .003 * s, 0), (math.cos(a), math.sin(a), .35), 0).tf(), mt)


def stem_leaves(g, p0, p1, seed, thorns=True, k0=.25, n=2, size=1.0):
    """stem with five-part rose leaves"""
    r = R(seed); st = M.foliage('#4d6636', '#6f8a4a', vein=0, transl=0); lf = M.foliage('#33553a', '#6d8f52', rough=.32, vein=8); p0, p1 = np.array(p0, float), np.array(p1, float); d = p1 - p0; L = np.linalg.norm(d); d = d / L; x = np.cross(d, [.3, 1, .1]); x /= np.linalg.norm(x); y = np.cross(d, x); bend = r.uniform(-.02, .02) * L * 4; pts = spline([p0, p0 + d * L * .5 + x * bend * .3, p1], 20); g.add(sweep(pts, np.linspace(.0030, .0024, 20), 8), st)
    if thorns:
        for k in range(4): i = 3 + k * 4; a = r.uniform(0, 6); q = x * math.cos(a) + y * math.sin(a); g.add(sweep([pts[i], pts[i] + q * .004, pts[i] + q * .0065 - d * .002], [.0018, .0010, .0002], 5), M.foliage('#7a5a3c', '#8f6a48', vein=0, transl=0))
    for k in range(n):
        i = int((k0 + (.85 - k0) * (k + .5) / n) * 19); a = seed * 1.7 + k * 2.6; q = x * math.cos(a) + y * math.sin(a); ax = q * .85 + d * .5; ax /= np.linalg.norm(ax); side = np.cross(ax, d); side /= np.linalg.norm(side); s = size * r.uniform(.9, 1.1); tipp = pts[i] + ax * .052 * s + [0, 0, -.006]; g.add(sweep(spline([pts[i], pts[i] + ax * .028 * s, tipp], 8), .0011, 5), st)
        for f, sg, sz in ((1.0, 0, 1.0), (.62, 1, .82), (.62, -1, .82), (.28, 1, .62), (.28, -1, .62)): dd = ax if sg == 0 else ax * .45 + side * sg * .9; g.add(P.orient(P.leaf_part(.044 * sz * s, .027 * sz * s, .45 + r.uniform(0, .3), .22, .0007, 7, 9, 1, .25, k + sg), pts[i] + (tipp - pts[i]) * f, dd, r.uniform(-.25, .25), d + [0, 0, .01]), lf)


def _rose_objs(parent, pal, seeds, s=1.0):
    """library of a few rose heads as meshes (shared by all copies)"""
    lib = []
    for k, (sd, op) in enumerate(seeds):
        g = Geo(); ps, ts = rose_part(sd, s, op); mt = petal(*PAL[pal]); [g.add(p, mt) for p in ps]; nb = [len(p.V) for p in ps]; h = Geo(); _hip(h, s * 1.0, M.foliage('#47663a', '#7a9a55', vein=3, transl=.15)); [g.add(p, h.mats[m]) for p, m in h.items]; o = g.obj(f'rose_{pal}_{k}', parent); n = len(o.data.vertices); tn = np.zeros(n); i = 0
        for q, t in zip(nb, ts): tn[i:i + q] = t; i += q
        o.data.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', tn.astype(np.float32)); lib.append(o)
    return lib


def _aim(d, spin=0.0):
    q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()); return (q.to_matrix() @ Matrix.Rotation(spin, 3, 'Z')).to_euler()


@M.cached
def wrap(name, col='#f0dfc6', col2='#b4506a'):
    """wrapping paper, cream with tiny hearts-dots outside, plain inside"""
    s = M.N(name); v = s.uv(); m = s.map(v, (1 / .028, 1 / .028, 0), (0, 0, .6)); fx, fy, _ = s.sep(m); a = s.math('SUBTRACT', s.math('FRACT', fx), .5); b = s.math('SUBTRACT', s.math('FRACT', fy), .5); d = s.math('SQRT', s.math('ADD', s.math('MULTIPLY', a, a), s.math('MULTIPLY', b, b))); k = s.rng(d, .15, .12); n = s.noise(s.obj(), 22, 4, .6); geo_ = s.n('ShaderNodeNewGeometry'); k = s.math('MULTIPLY', k, s.math('SUBTRACT', 1, geo_.outputs['Backfacing'])); c = s.mix(s.rng(n, .3, .7), M.lin(col, .92), M.lin(col, 1.05)); c = s.mix(s.math('MULTIPLY', k, .8), c, col2); nb = s.bump(n, .35, .004, s.bump(s.noise(s.obj(), 300, 3), .15, .0005)); return s.done(s.mixs(.30, s.pbr(c, .6, nb, spec=.35), s.transl(c, nb)))


def bouquet(name, parent=None, loc=(0, 0, 0), n=13, pal='red', mixpal='pink', seed=2):
    """origin = the tied neck where a hand holds it; flowers towards +Z (top at about 0.26 m), stems to -0.15 m"""
    o = empty(name, loc, parent=parent); r = R(seed); lib = _rose_objs(o, pal, ((1, .95), (2, 1.1), (3, .78)), 1.12) + _rose_objs(o, mixpal, ((4, 1.05), (5, .85)), 1.05); pts = []
    for k in range(n): q = math.sqrt((k + .35) / n); a = k * 2.39996; th = q * .62; pts.append((a, th))
    used = set(); g = Geo()
    for k, (a, th) in enumerate(pts):
        d = np.array([math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th)]); L = .212 - .030 * (th / .62) ** 2 + r.uniform(-.006, .006); p = d * L; i = (3 + k % 2) if k % 4 == 2 else k % 3; sc = r.uniform(.94, 1.08); dd = d + r.normal(0, .05, 3)
        if i not in used: used.add(i); lib[i].location = p; lib[i].rotation_euler = _aim(dd, r.uniform(0, 6)); lib[i].scale = (sc,) * 3
        else: x = instance(lib[i], f'{name}_rose_{k}', p, _aim(dd, r.uniform(0, 6)), sc, o)
        stem_leaves(g, (-d[0] * .035, -d[1] * .035, -.13 + r.uniform(-.015, .015)), p - d * .010, k, False, .72, 1, .95)
    for k in range(14):       # leaves and small green sprays between and round the flowers
        a = k * TAU / 14 + r.uniform(-.1, .1); th = .74 + r.uniform(-.06, .08); d = np.array([math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th)]); b = d * .135; lf = M.foliage('#33553a', '#6d8f52', rough=.32, vein=8); g.add(P.orient(P.leaf_part(.080, .046, .5, .2, .0008, 7, 11, 1, .3, k), b, d + [0, 0, .1], r.uniform(-.4, .4)), lf)
    g.obj(name + '_green', o); g = Geo()
    # paper: inner tissue and outer sheet, both wound into a cone with soft pleats
    for lay, (mt, turn, hmax, rn, rt, ph) in enumerate(((M.paper('#c9bfd8', .4), 1.12, .150, .021, .098, .4), (wrap(), 1.16, .128, .024, .098, 2.2))):
        nu, nv = 150, 26; u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); a = ph + U * turn * TAU; h = hmax * (1 + .07 * np.sin(a * 3 + 1) + .05 * np.sin(a * 7.0 + lay)) ; zz = -.055 + V * (h + .055); t = np.clip(zz / hmax, -.4, 1.3); rad = np.where(t > 0, rn + (rt - rn) * np.clip(t, 0, 2) ** .82, rn + .016 * (-t / .4) ** 1.1 * 1.3); pl = (.0045 * np.sin(a * 11 + lay) + .003 * np.sin(a * 23 + 2)) * np.clip(np.abs(t) * 2.2, .25, 1.3); rad = rad + pl + U * .003 + lay * .003 + .010 * np.clip(t - .8, 0, 1) * np.sin(a * 5); g.add(sheet(np.stack([rad * np.cos(a), rad * np.sin(a), zz], -1)[::-1], .0007, uv=np.stack([U * .75, V * .26], -1)[::-1]), mt)
    g.obj(name + '_paper', o); g = Geo(); import party; a = np.linspace(0, TAU, 50, endpoint=False); mt = party.satin('#a8384f')
    for k in range(3): g.add(sweep(np.stack([np.cos(a) * .0300, np.sin(a) * .0300, -.004 + .006 * k + .003 * np.cos(a + k)], -1), 1, sec=[(.0045 * math.cos(t), .0010 * math.sin(t)) for t in np.linspace(0, TAU, 10, endpoint=False)], closed=True, up=(0, 0, 1)), mt)
    b = Geo(); party.bow(b, (0, 0, 0), .050, '#a8384f'); [g.add(p.tf(r=(math.pi / 2, 0, 0), loc=(0, -.031, .002)), b.mats[m]) for p, m in b.items]
    for s in (-1, 1): z = np.linspace(0, 1, 20); w = np.linspace(-.5, .5, 5); G = np.stack([np.stack([s * (.006 + .020 * zz + .006 * math.sin(zz * 6)) + ww * .013, np.full(5, -.034 - .006 * math.sin(zz * 5 + s)), np.full(5, -.004 - zz * .115 - (.010 if abs(ww) > .4 else (.0 if abs(ww) > .1 else -.008)) * (zz > .97))], -1) for zz in z for ww in [w]]) if 0 else np.stack([np.stack([s * (.006 + .020 * zz + .006 * math.sin(zz * 6)) + w * .013, np.full(5, -.034 - .006 * math.sin(zz * 5 + s)), -.004 - zz * .115 - .010 * np.abs(w) * 2 * (zz > .97)], -1) for zz in z]); g.add(sheet(G, .0007), mt)
    g.obj(name + '_ribbon', o); return o


def vase(name, parent=None, loc=(0, 0, 0), n=5, pal='red', seed=4):
    """loose roses in a round glass-blue vase"""
    o = empty(name, loc, parent=parent); r = R(seed); g = Geo(); g.add(lathe([(0, .004), (.036, .004), (.040, 0), (.046, .004), (.064, .035), (.070, .070), (.058, .110), (.036, .140), (.032, .158), (.041, .178), (.038, .179), (.028, .158), (.032, .140), (.053, .110), (.064, .070), (0, .065)], 52, smooth=70), M.ceramic('#3f7f83', rough=.1)); import party; g.add(P.ring_part(.0702, .070, .0022, 64, .0006), M.ceramic('honey')); g.obj(name + '_vase', o); lib = _rose_objs(o, pal, ((11, 1.0), (12, .8)), 1.1) + _rose_objs(o, 'cream', ((13, 1.0),), 1.1); g = Geo(); used = set()
    for k in range(n):
        a = k * 2.39996 + .5; th = .08 + .50 * math.sqrt(k / n); d = np.array([math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th)]); L = .195 - .03 * k / n + r.uniform(-.01, .01); p = np.array([0, 0, .15]) + d * L; i = k % 3; stem_leaves(g, (-d[0] * .03, -d[1] * .03, .08), p - d * .008, k + 9, True, .55, 2, 1.1)
        if i not in used: used.add(i); lib[i].location = p; lib[i].rotation_euler = _aim(d, r.uniform(0, 6))
        else: instance(lib[i], f'{name}_rose_{k}', p, _aim(d, r.uniform(0, 6)), r.uniform(.92, 1.05), o)
    g.obj(name + '_green', o); return o


def single(name, parent=None, loc=(0, 0, 0), pal='red', seed=7, L=.34):
    """one long rose lying or held; origin at the foot of the stem, flower towards +Z"""
    o = empty(name, loc, parent=parent); lib = _rose_objs(o, pal, ((seed, .9),), 1.1); lib[0].location = (0, 0, L); g = Geo(); stem_leaves(g, (0, 0, 0), (0, 0, L - .008), seed, True, .35, 3, 1.15); g.obj(name + '_green', o); return o
