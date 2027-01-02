"""Cycles materials. Colours come from painted vertex colours ('Col') and pictures made in numpy; the shaders add
fine relief, sheen and a little light under the skin."""
import bpy, numpy as np
from chars_face import srgb

L = lambda h, a=1: (*srgb(h), a)


class NT:
    """tiny helper for node trees"""
    def __init__(self, name):
        old = bpy.data.materials.get(name)
        if old: bpy.data.materials.remove(old)
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True
        self.t = self.m.node_tree; self.b = self.t.nodes['Principled BSDF']; self.o = self.t.nodes['Material Output']

    def n(self, kind, **kw):
        q = self.t.nodes.new(kind)
        for k, v in kw.items():
            if k.startswith('i_'): q.inputs[k[2:].replace('_', ' ')].default_value = v
            else: setattr(q, k, v)
        return q

    def l(self, a, b): self.t.links.new(a, b)

    def set(self, **kw):
        for k, v in kw.items(): self.b.inputs[k.replace('_', ' ')].default_value = v

    def attr(self, name, out='Color'):
        q = self.n('ShaderNodeAttribute', attribute_name=name); return q.outputs[out]

    def math(self, op, a, b=None, c=None, clamp=False):
        q = self.n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: self.l(v, q.inputs[i])
        return q.outputs[0]

    def mix(self, a, b, f, mode='MIX'):
        q = self.n('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True)
        for s, v in ((q.inputs[0], f), (q.inputs[6], a), (q.inputs[7], b)):
            if isinstance(v, (int, float)): s.default_value = v
            elif isinstance(v, tuple): s.default_value = v
            else: self.l(v, s)
        return q.outputs[2]

    def noise(self, vec, scale, detail=2, rough=.5, out='Fac'):
        q = self.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail
        q.inputs['Roughness'].default_value = rough
        if vec is not None: self.l(vec, q.inputs['Vector'])
        return q.outputs[0]

    def bump(self, h, strength=.3, dist=.001, normal=None):
        q = self.n('ShaderNodeBump'); q.inputs['Strength'].default_value = strength; q.inputs['Distance'].default_value = dist
        self.l(h, q.inputs['Height'])
        if normal: self.l(normal, q.inputs['Normal'])
        return q.outputs[0]


def skin(name='skin', freckles=0.0, sss=0.14):
    t = NT(name); col = t.attr('Col'); rest = t.attr('rest', 'Vector')
    n1 = t.noise(rest, 260, 3); n2 = t.noise(rest, 30, 2)
    c = t.mix(col, (1.0, .80, .72, 1), t.math('MULTIPLY', n2, 0.16), 'MULTIPLY')
    if freckles:
        v = t.n('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 125; t.l(rest, v.inputs['Vector'])
        dot = t.math('LESS_THAN', v.outputs['Distance'], 0.24)
        big = t.math('GREATER_THAN', t.noise(rest, 90, 1), 0.47)
        f = t.math('MULTIPLY', t.math('MULTIPLY', dot, big), t.attr('freckle', 'Fac'))
        c = t.mix(c, L('#a8603c'), t.math('MULTIPLY', f, freckles))
    t.l(c, t.b.inputs['Base Color'])
    t.set(Subsurface_Weight=sss, Subsurface_Scale=0.012, Roughness=0.46, Specular_IOR_Level=0.42, Coat_Weight=0.05, Coat_Roughness=0.35)
    t.b.inputs['Subsurface Radius'].default_value = (1.0, 0.36, 0.20)
    # wetter lips: roughness from the attribute
    r = t.math('SUBTRACT', 0.50, t.math('MULTIPLY', t.attr('wet', 'Fac'), 0.24)); t.l(r, t.b.inputs['Roughness'])
    t.l(t.bump(n1, .12, .0006), t.b.inputs['Normal'])
    return t.m


def image(name, arr, srgb_out=True):
    """numpy linear rgb -> packed sRGB image"""
    a = np.clip(arr, 0, 1); a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    h, w = a.shape[:2]; old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new(name, w, h); px = np.ones((h, w, 4), np.float32); px[..., :3] = a
    im.pixels.foreach_set(px[::-1].ravel()); im.pack(); return im


def eye(name, arr):
    t = NT(name); im = t.n('ShaderNodeTexImage', image=image(name + '_tex', arr)); uv = t.n('ShaderNodeUVMap', uv_map='uv'); t.l(uv.outputs[0], im.inputs[0])
    t.l(im.outputs[0], t.b.inputs['Base Color']); t.set(Roughness=0.12, Specular_IOR_Level=0.5, Coat_Weight=1.0, Coat_Roughness=0.03)
    # a breath of own light keeps the iris deep but never dead
    t.l(im.outputs[0], t.b.inputs['Emission Color']); t.set(Emission_Strength=0.10)
    return t.m


def glint(name='glint'):
    t = NT(name); t.set(Base_Color=(1, 1, 1, 1), Emission_Color=(1, .985, .95, 1), Emission_Strength=0.95, Roughness=.3); return t.m


def hair(name, dark, mid, light, rough=.42, sheen=.0):
    """strands: colour runs along the lock, every lock a bit different, fine lines as relief"""
    t = NT(name); uv = t.n('ShaderNodeUVMap', uv_map='uv'); s = t.n('ShaderNodeSeparateXYZ'); t.l(uv.outputs[0], s.inputs[0])
    sh = t.attr('shade', 'Fac'); ao = t.attr('ao', 'Fac')
    cv = t.n('ShaderNodeCombineXYZ'); t.l(t.math('MULTIPLY', s.outputs[0], 9.0), cv.inputs[0]); t.l(t.math('MULTIPLY', s.outputs[1], 1.1), cv.inputs[1]); t.l(t.math('MULTIPLY', sh, 31.0), cv.inputs[2])
    st = t.noise(cv.outputs[0], 2.6, 3, .6)
    f = t.math('ADD', t.math('MULTIPLY', st, 0.95), t.math('MULTIPLY', t.math('SUBTRACT', sh, 0.5), 0.17))
    r = t.n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .24; e[0].color = L(dark); e[1].position = .80; e[1].color = L(light)
    q = r.color_ramp.elements.new(.50); q.color = L(mid); t.l(f, r.inputs[0])
    c = t.mix(r.outputs[0], L(dark), t.math('MULTIPLY', t.math('SUBTRACT', 1.0, ao), 0.85))
    t.l(c, t.b.inputs['Base Color'])
    fine = t.n('ShaderNodeCombineXYZ'); t.l(t.math('MULTIPLY', s.outputs[0], 34.0), fine.inputs[0]); t.l(t.math('MULTIPLY', s.outputs[1], 1.6), fine.inputs[1]); t.l(t.math('MULTIPLY', sh, 17.0), fine.inputs[2])
    h = t.noise(fine.outputs[0], 1.5, 2); t.l(t.bump(h, .42, .0016), t.b.inputs['Normal'])
    t.set(Roughness=rough, Specular_IOR_Level=.45, Anisotropic=.55, Sheen_Weight=sheen, Coat_Weight=.05, Coat_Roughness=.3)
    return t.m


def plain(name, col, rough=.5, **kw):
    t = NT(name); t.set(Base_Color=L(col), Roughness=rough, **kw); return t.m


def satin(name, col, dark):
    t = NT(name); lw = t.n('ShaderNodeLayerWeight', i_Blend=.35); n = t.noise(t.attr('rest', 'Vector'), 14, 2)
    c = t.mix(L(col), L(dark), t.math('MULTIPLY', n, .5)); t.l(c, t.b.inputs['Base Color'])
    t.set(Roughness=.33, Sheen_Weight=.5, Sheen_Roughness=.3, Anisotropic=.6); return t.m


# ------------------------------------------------------------------ cloth: colour from 'Col', relief from metric uv
def _cloth(name, rough=.8, sheen=.35, ao=.9):
    t = NT(name); uv = t.n('ShaderNodeUVMap', uv_map='uv'); sep = t.n('ShaderNodeSeparateXYZ'); t.l(uv.outputs[0], sep.inputs[0])
    t.u, t.v = sep.outputs[0], sep.outputs[1]; t.uvv = uv.outputs[0]; t.rest = t.attr('rest', 'Vector'); t.col = t.attr('Col')
    t.rib = t.attr('rib', 'Fac'); t.ao = t.attr('ao', 'Fac'); t.aof = ao
    t.set(Roughness=rough, Sheen_Weight=sheen, Sheen_Roughness=.45, Specular_IOR_Level=.25); return t


def _finish(t, c, h, strength, dist, warm=(.62, .36, .34, 1)):
    dk = t.mix(c, warm, 1.0, 'MULTIPLY'); dk = t.mix(dk, (.55, .55, .55, 1), .6, 'MULTIPLY')
    c = t.mix(c, dk, t.math('MULTIPLY', t.math('SUBTRACT', 1.0, t.ao), t.aof, clamp=True))
    t.l(c, t.b.inputs['Base Color'])
    if h is not None: t.l(t.bump(h, strength, dist), t.b.inputs['Normal'])
    return t.m


def knit(name='knit', su=.0098, sv=.0076):
    """V stitches in columns; ribs where the 'rib' mask is set"""
    t = _cloth(name, .90, .22); mm = t.math
    fu = mm('ABSOLUTE', mm('SUBTRACT', mm('FRACT', mm('DIVIDE', t.u, su)), .5))          # 0 middle .. .5 edge
    w = mm('FRACT', mm('ADD', mm('DIVIDE', t.v, sv), mm('MULTIPLY', fu, 1.5)))
    st = mm('SINE', mm('MULTIPLY', w, 3.14159)); yarn = mm('POWER', st, .55)
    gap = mm('SMOOTH_MIN', mm('MULTIPLY', mm('SUBTRACT', .5, fu), 7.0), 1.0, .2); mid = mm('SMOOTH_MIN', mm('ADD', mm('MULTIPLY', fu, 9.0), .35), 1.0, .2)
    hk = mm('MULTIPLY', yarn, mm('MULTIPLY', gap, mid))
    rb = mm('POWER', mm('ABSOLUTE', mm('SINE', mm('MULTIPLY', t.u, 3.14159 / .0078))), .6)
    h = mm('ADD', mm('MULTIPLY', hk, mm('SUBTRACT', 1.0, t.rib)), mm('MULTIPLY', rb, t.rib))
    fz = t.noise(t.rest, 900, 2); hh = mm('ADD', h, mm('MULTIPLY', fz, .25))
    c = t.mix(t.mix(t.col, (.50, .42, .44, 1), 1.0, 'MULTIPLY'), t.col, mm('ADD', .18, mm('MULTIPLY', h, .95), clamp=True))
    c = t.mix(c, (1.14, 1.08, 1.04, 1), mm('MULTIPLY', t.noise(t.rest, 24, 2), .5), 'MULTIPLY')
    return _finish(t, c, hh, .9, .0022)


def cord(name='cord', s=.0052):
    """corduroy: soft vertical ridges"""
    t = _cloth(name, .80, .28); mm = t.math
    r = mm('POWER', mm('ABSOLUTE', mm('SINE', mm('MULTIPLY', t.u, 3.14159 / s))), .7)
    n = t.noise(t.rest, 500, 2); c = t.mix(t.mix(t.col, (.52, .46, .55, 1), 1.0, 'MULTIPLY'), t.mix(t.col, (1.18, 1.12, 1.12, 1), 1.0, 'MULTIPLY'), r)
    c = t.mix(c, (1.25, 1.2, 1.2, 1), mm('MULTIPLY', t.noise(t.rest, 16, 2), .35), 'MULTIPLY')
    return _finish(t, c, mm('ADD', r, mm('MULTIPLY', n, .3)), .8, .0016)


def woven(name='woven', sheen=.15, rough=.75, s=.0016, slub=.5):
    """plain cotton: tiny threads and soft unevenness"""
    t = _cloth(name, rough, sheen); mm = t.math
    a = mm('SINE', mm('MULTIPLY', t.u, 6.28318 / s)); b = mm('SINE', mm('MULTIPLY', t.v, 6.28318 / s)); w = mm('MULTIPLY', a, b)
    n = t.noise(t.rest, 30, 3); big = t.noise(t.rest, 9, 2)
    c = t.mix(t.col, (.80, .74, .76, 1), mm('MULTIPLY', n, slub), 'MULTIPLY'); c = t.mix(c, (1.16, 1.12, 1.1, 1), mm('MULTIPLY', big, .5), 'MULTIPLY')
    return _finish(t, c, mm('ADD', mm('MULTIPLY', w, .35), mm('MULTIPLY', n, 1.0)), .22, .0014)


def satin_cloth(name='satin'):
    t = _cloth(name, .50, .18); mm = t.math; lw = t.n('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    c = t.mix(t.col, t.mix(t.col, (1.6, 1.45, 1.5, 1), 1.0, 'MULTIPLY'), mm('MULTIPLY', lw.outputs[1], .7))
    t.set(Specular_IOR_Level=.38, Anisotropic=.4)
    a = mm('SINE', mm('MULTIPLY', t.u, 6.28318 / .0030)); b = mm('SINE', mm('MULTIPLY', mm('ADD', t.v, mm('MULTIPLY', t.u, .5)), 6.28318 / .0042)); w = mm('MULTIPLY', mm('MULTIPLY', a, b), .10)
    return _finish(t, c, mm('ADD', t.noise(t.rest, 40, 3), w), .16, .0022)


def leather(name='leather', rough=.34):
    t = _cloth(name, rough, .0); v = t.n('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 420; t.l(t.rest, v.inputs['Vector'])
    c = t.mix(t.col, (1.35, 1.2, 1.1, 1), t.math('MULTIPLY', t.noise(t.rest, 22, 2), .5), 'MULTIPLY')
    t.set(Specular_IOR_Level=.5, Coat_Weight=.35, Coat_Roughness=.22); return _finish(t, c, v.outputs['Distance'], .10, .001)


def metal(name, col, rough=.22):
    t = NT(name); t.set(Base_Color=L(col), Metallic=1.0, Roughness=rough); return t.m


def pearl(name='pearl'):
    t = NT(name); t.set(Base_Color=L('#f5ead9'), Roughness=.2, Coat_Weight=.8, Coat_Roughness=.08, Subsurface_Weight=.2, Subsurface_Scale=.004, Sheen_Weight=.3); return t.m


def grey(name='grey', c=.42):
    t = NT(name); t.set(Base_Color=(c, c * .96, c * .92, 1), Roughness=.55); return t.m


def velvet(name='velvet'):
    t = _cloth(name, .70, .9); mm = t.math; t.set(Sheen_Roughness=.28); lw = t.n('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .45
    n = t.noise(t.rest, 26, 3); c = t.mix(t.mix(t.col, (.62, .58, .66, 1), 1.0, 'MULTIPLY'), t.mix(t.col, (1.45, 1.35, 1.4, 1), 1.0, 'MULTIPLY'), mm('ADD', mm('MULTIPLY', n, .55), mm('MULTIPLY', lw.outputs[1], .55), clamp=True))
    return _finish(t, c, t.noise(t.rest, 700, 2), .25, .0009)


def printed(name='print', petal='#f3e3c6', heart='#d99a3d', leaf='#35575c', cell=.034):
    """cotton with a small flower print drawn from the uv"""
    t = _cloth(name, .78, .25); mm = t.math
    v = t.n('ShaderNodeTexVoronoi', feature='F1'); v.inputs['Scale'].default_value = 1 / cell; v.inputs['Randomness'].default_value = .55; t.l(t.uvv, v.inputs['Vector'])
    d = t.n('ShaderNodeVectorMath', operation='SUBTRACT'); sc = t.n('ShaderNodeVectorMath', operation='SCALE'); sc.inputs[3].default_value = 1 / cell; t.l(t.uvv, sc.inputs[0]); t.l(sc.outputs[0], d.inputs[0]); t.l(v.outputs['Position'], d.inputs[1])
    vs = t.n('ShaderNodeVectorMath', operation='SCALE'); vs.inputs[3].default_value = 1.0; t.l(d.outputs[0], vs.inputs[0]); s = t.n('ShaderNodeSeparateXYZ'); t.l(vs.outputs[0], s.inputs[0])
    a = mm('ARCTAN2', s.outputs[1], s.outputs[0]); r = v.outputs['Distance']; cl = t.n('ShaderNodeSeparateColor'); t.l(v.outputs['Color'], cl.inputs[0]); a = mm('ADD', a, mm('MULTIPLY', cl.outputs[0], 6.28))
    pet = mm('ADD', .19, mm('MULTIPLY', mm('ABSOLUTE', mm('SINE', mm('MULTIPLY', a, 2.5))), .13)); inn = mm('LESS_THAN', r, pet); mid = mm('LESS_THAN', r, .085)
    lf = mm('MULTIPLY', mm('LESS_THAN', r, mm('ADD', .30, mm('MULTIPLY', mm('SINE', mm('MULTIPLY', a, 2.0)), .14))), mm('GREATER_THAN', r, .2))
    c = t.mix(t.col, L(leaf), mm('MULTIPLY', lf, .75)); c = t.mix(c, L(petal), mm('MULTIPLY', inn, .92)); c = t.mix(c, L(heart), mid)
    n = t.noise(t.rest, 30, 3); c = t.mix(c, (.82, .78, .8, 1), mm('MULTIPLY', n, .45), 'MULTIPLY'); return _finish(t, c, n, .22, .0014)


def crepe(name='crepe', cell=.030):
    """soft dress cloth with a tone-on-tone pattern of small blossoms, a little silkier than the ground"""
    t = _cloth(name, .66, .30); mm = t.math
    sc = t.n('ShaderNodeVectorMath', operation='SCALE'); sc.inputs[3].default_value = 1 / cell; t.l(t.uvv, sc.inputs[0])
    v = t.n('ShaderNodeTexVoronoi', feature='F1'); v.inputs['Scale'].default_value = 1.0; v.inputs['Randomness'].default_value = .35; t.l(sc.outputs[0], v.inputs['Vector'])
    d = t.n('ShaderNodeVectorMath', operation='SUBTRACT'); t.l(sc.outputs[0], d.inputs[0]); t.l(v.outputs['Position'], d.inputs[1]); s = t.n('ShaderNodeSeparateXYZ'); t.l(d.outputs[0], s.inputs[0])
    cl = t.n('ShaderNodeSeparateColor'); t.l(v.outputs['Color'], cl.inputs[0]); a = mm('ADD', mm('ARCTAN2', s.outputs[1], s.outputs[0]), mm('MULTIPLY', cl.outputs[0], 6.28)); r = v.outputs['Distance']
    pet = mm('ADD', .17, mm('MULTIPLY', mm('ABSOLUTE', mm('SINE', mm('MULTIPLY', a, 2.5))), .12)); fl = mm('MULTIPLY', mm('SMOOTH_MAX', mm('MULTIPLY', mm('SUBTRACT', pet, r), 18.0), 0.0, .1), 1.0, clamp=True); mid = mm('LESS_THAN', r, .055)
    c = t.mix(t.col, t.mix(t.col, (1.42, 1.55, 1.48, 1), 1.0, 'MULTIPLY'), mm('MULTIPLY', fl, .85)); c = t.mix(c, L('#e7c98f'), mm('MULTIPLY', mid, .8))
    n = t.noise(t.rest, 34, 3); big = t.noise(t.rest, 9, 2); c = t.mix(c, (.80, .72, .76, 1), mm('MULTIPLY', n, .55), 'MULTIPLY'); c = t.mix(c, (1.2, 1.12, 1.14, 1), mm('MULTIPLY', big, .5), 'MULTIPLY')
    w = mm('MULTIPLY', mm('SINE', mm('MULTIPLY', t.u, 6.28318 / .0022)), mm('SINE', mm('MULTIPLY', t.v, 6.28318 / .0022)))
    return _finish(t, c, mm('ADD', mm('ADD', n, mm('MULTIPLY', w, .12)), mm('MULTIPLY', fl, .25)), .28, .0016)
