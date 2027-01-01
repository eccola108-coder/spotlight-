"""Grown-ups and small things to wear, on top of the toy children of add-ing/render/toy.py."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../add-ing/render'))
import toy
from toy import *

toy.LOOK.update(
    bob=dict(toy.LOOK['boy']),
    sam=dict(toy.LOOK['boy'], hair='#2b211f', top='#d9634e', bottom='#3f6a5c', shoe='#e8a93c'),
    ann=dict(toy.LOOK['girl'], hair='#d99a3d', top='#7d6bb8', bottom='#3f8f86', shoe='#d9543f'),
    tim=dict(hair='#4a3022', top='#8fb9d8', stripe='#eef4f8', bottom='#35426b', shoe='#7a4a2c', sole='#3b2a22'),
    dad=dict(hair='#6b4428', top='#3f8f76', stripe='#f3e6cf', bottom='#4a5378', shoe='#7a4a2c', sole='#f1e6d2'),
    mum=dict(hair='#8a4526', top='#d9634e', stripe='#f7ead2', bottom='#3c5a92', shoe='#d9634e', sole='#f8f1e4'),
)


class Kid(Figure):
    """A child with a look of its own."""
    def __init__(s, look='bob', eyes='open', mouth='smile', **over):
        kind = 'girl' if look in ('ann', 'girl') else 'boy'
        super().__init__(kind, eyes=eyes, mouth=mouth, **dict(toy.LOOK[look], **over))

    def winter(s, hat='#5b74b4', scarf='#d9634e'):
        """A bobble hat and a scarf."""
        P, R = s.parts, HEAD_R
        h = ellipsoid(R * 1.16, R * 1.15, R * 1.10, paint(hat, rough=.85, coat=0), seg=64)
        bm = bmesh.new()
        bm.from_mesh(h.data)
        n = V((0, .34, .94)).normalized()
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * .13, plane_no=-n, clear_outer=True)
        bm.to_mesh(h.data)
        bm.free()
        md = h.modifiers.new('s', 'SOLIDIFY')
        md.thickness = .03
        P['h_hat'] = h
        q = n * .13                                       # the hair stays under the hat
        for k in ('hair',):
            bm = bmesh.new()
            bm.from_mesh(P[k].data)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=q, plane_no=n, clear_outer=True)
            bm.to_mesh(P[k].data)
            bm.free()
        for side in 'LR':                                 # long sleeves and warm legs
            P['fa' + side].data.materials[0] = P['ua' + side].data.materials[0]
            P['el' + side].data.materials[0] = P['ua' + side].data.materials[0]
            m = P['pelvis'].data.materials[0] if s.kind == 'boy' else paint('#f3ead9', rough=.8, coat=0)
            for k in ('th', 'kn', 'si'):
                P[k + side].data.materials[0] = m
            P['ha' + side].data.materials[0] = paint(scarf, rough=.9, coat=0)
        rim = tube([(cos(a) * R * 1.135, sin(a) * R * 1.13, 0) for a in [i * TAU / 24 for i in range(24)]], .052, paint('#fbf3e4', rough=.9, coat=0), cyclic=True)
        rim.data.transform(M.Translation(n * .135) @ V((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4())
        P['h_rim'] = rim
        p = ellipsoid(.10, .10, .10, paint('#fbf3e4', rough=.95, coat=0), seg=24)
        p.data.transform(M.Translation(n * R * 1.19))
        P['h_pom'] = p
        sc = tube([(cos(a) * .135, sin(a) * .125, .44 + .012 * sin(a * 2)) for a in [i * TAU / 16 for i in range(16)]], .050, paint(scarf, rough=.9, coat=0), cyclic=True)
        e = tube([(.07, -.14, .43), (.10, -.185, .34), (.11, -.195, .20)], .045, paint(scarf, rough=.9, coat=0), radii=[.9, 1, 1.05])
        s.wear = [sc, e]
        return s

    def pose(s, *a, **k):
        super().pose(*a, **k)
        for o in getattr(s, 'wear', ()):
            o.matrix_world = s.m['che']

    def every(s):
        return list(s.parts.values()) + list(getattr(s, 'wear', ()))


class Adult(Kid):
    """Longer legs, a longer and broader body, a smaller head, calm clothes without the children's stripes."""
    HIPZ, HX = .885, .112
    TH, SH = .385, .385
    WAIST, SHZ, SHX = .07, .535, .272
    UA, FA = .315, .285
    NECK, HC = .585, .335
    HEAD = .90

    def __init__(s, look='tim', eyes='open', mouth='smile', tie=None, **over):
        s.look, s.fem = look, look == 'mum'
        L = dict(toy.LOOK[look], **over)
        Figure.__init__(s, 'girl' if s.fem else 'boy', eyes=eyes, mouth=mouth, **L)
        P = s.parts
        for k in ('stripe0', 'stripe1'):                    # no stripes: a speck inside the body
            P[k].data.transform(M.Diagonal((.1, .1, .1, 1)))
        for k in ('chest', 'collar'):
            P[k].data.transform(M.Diagonal((1.13, 1.06, 1.285, 1)))
        for k in ('pelvis',):
            P[k].data.transform(M.Diagonal((1.05, 1.02, 1.12, 1)))
        if 'skirt' in P:
            bpy.data.objects.remove(P['skirt'])
            P['skirt'] = lathe(smooth_profile([(.325, -.40), (.332, -.385), (.305, -.22), (.250, -.04), (.205, .07), (.178, .13)]), paint(L['bottom']), sy=1.0)
            md = P['skirt'].modifiers.new('s', 'SOLIDIFY')
            md.thickness = .02
        if not s.fem:                                       # long trousers and sleeves
            for side in 'LR':
                for k in ('kn', 'si', 'so'):
                    P[k + side].data.materials[0] = paint(L['bottom'])
                    P[k + side].data.transform(M.Diagonal((1.16, 1.16, 1, 1)))
                for k in ('fa', 'el', 'cuff'):
                    P[k + side].data.materials[0] = paint(L['top'])
                P['fa' + side].data.transform(M.Diagonal((1.14, 1.14, .93, 1)))
        w = s.wear = []
        if not s.fem:
            for sg in (-1, 1):                               # shirt collar
                c = ellipsoid(.062, .020, .034, paint(L['stripe']), seg=24)
                c.data.transform(M.Translation((sg * .050, -.098, .560)) @ M.Rotation(sg * rad(28), 4, 'Y') @ M.Rotation(rad(-28), 4, 'X'))
                w.append(c)
        if tie:
            t = paint(tie, rough=.5)
            k = ellipsoid(.034, .026, .032, t, seg=24)
            k.data.transform(M.Translation((0, -.118, .535)))
            bm = bmesh.new()
            pr = [(.020, .520, -.126), (.036, .40, -.160), (.050, .26, -.180), (.056, .16, -.181), (0, .085, -.178)]
            L_, R_ = [], []
            for hw, z, y in pr:
                L_.append(bm.verts.new((-hw, y, z)))
                R_.append(bm.verts.new((hw, y, z)))
            for i in range(len(pr) - 1):
                bm.faces.new((L_[i], L_[i + 1], R_[i + 1], R_[i]))
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
            b = from_bm(bm, 'tie', t)
            md = b.modifiers.new('s', 'SOLIDIFY')
            md.thickness = .022
            md = b.modifiers.new('b', 'BEVEL')
            md.width = .008
            md.segments = 3
            w += [k, b]
        elif not s.fem:
            for z in (.10, .22, .34, .46):
                c = ellipsoid(.013, .008, .013, paint(L['stripe']), seg=16)
                c.data.transform(M.Translation((0, -.172 if z < .4 else -.150, z)))
                w.append(c)
        belt = lathe([(.176, .085), (.188, .088), (.190, .105), (.188, .122), (.176, .125)], paint('#5a3a28' if not s.fem else L['stripe']), sy=.82)
        belt.data.transform(M.Diagonal((1.06, 1.05, 1, 1)))
        s.belt = belt

    def _hair(s, col, hat):
        """Short with a parting for a man; a bun for a woman."""
        if not s.fem:
            s.kind = 'boy'
            Figure._hair(s, col, hat)
            m = paint(col, rough=.42, coat=.3)
            old = s.parts['hair']
            bm = bmesh.new()                                  # the boys' two tufts come off
            bm.from_mesh(old.data)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, HEAD_R * 1.10), plane_no=(0, 0, 1), clear_outer=True)
            bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
            bm.to_mesh(old.data)
            bm.free()
            top = ellipsoid(HEAD_R * .80, HEAD_R * .86, HEAD_R * .30, m, seg=48)
            top.data.transform(M.Translation((.02, .02, HEAD_R * .86)) @ M.Rotation(rad(-6), 4, 'Y'))
            s.parts['hair'] = merge([old, top], m, voxel=.0115, smooth_it=8)
            return
        Figure._hair(s, col, hat)
        m = paint(col, rough=.42, coat=.3)
        for k in ('bunchL', 'bunchR', 'bandL', 'bandR'):
            bpy.data.objects.remove(s.parts.pop(k))
        b = ellipsoid(.150, .140, .135, m, seg=48)
        b.data.transform(M.Translation((0, .16, HEAD_R * 1.16)))
        s.parts['h_bun'] = b
        r = tube([(cos(a) * .088, .125 + sin(a) * .080, HEAD_R * 1.00 + .03 * sin(a)) for a in [i * TAU / 16 for i in range(16)]], .022, paint('#f0b53f'), cyclic=True)
        s.parts['h_ring'] = r

    def pose(s, *a, **k):
        super().pose(*a, **k)
        S = s.m['hd'] @ M.Diagonal((s.HEAD, s.HEAD, s.HEAD, 1))
        for n, o in s.parts.items():
            if n in ('head', 'earL', 'earR', 'nose', 'hair') or n.startswith('f_') or n.startswith('h_'):
                o.matrix_world = S
        s.belt.matrix_world = s.m['pel']

    def every(s):
        return super().every() + [s.belt]


def scaled(f, loc, k):
    """After pose(): the whole figure at another size, standing at loc."""
    S = M.Translation(V(loc)) @ M.Diagonal((k, k, k, 1))
    for o in f.every():
        o.matrix_world = S @ o.matrix_world
    f.m = {n: S @ m for n, m in f.m.items()}
