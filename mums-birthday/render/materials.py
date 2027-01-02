"""Materials: short node helpers and the surfaces of the flat.  Every colour gets soft variation, a warm shade in the
creases (vertex layer 'ao', baked in flat.py) and its own shine."""
import bpy, math
from flat_params import C
from textures import tex


def lin(h, k=1.0):
    h = C.get(h, h).lstrip('#'); o = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255; o.append((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k)
    return tuple(o) + (1.0,)


class N:
    """tiny node builder"""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.l = s.t.links
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial')

    def n(s, typ, **k):
        o = s.t.nodes.new(typ)
        for a, v in k.items(): setattr(o, a, v)
        return o

    def put(s, sock, v):
        if v is None: return
        if isinstance(v, bpy.types.NodeSocket): s.l.new(v, sock)
        elif sock.type == 'RGBA' and isinstance(v, str): sock.default_value = lin(v)
        elif sock.type == 'VECTOR' and not hasattr(v, '__len__'): sock.default_value = (v, v, v)
        elif sock.type == 'RGBA' and not hasattr(v, '__len__'): sock.default_value = (v, v, v, 1)
        else: sock.default_value = v

    def uv(s): return s.n('ShaderNodeUVMap', uv_map='UV').outputs[0]
    def obj(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def gen(s): return s.n('ShaderNodeTexCoord').outputs['Generated']

    def map(s, v, sc=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)):
        o = s.n('ShaderNodeMapping'); s.put(o.inputs[0], v); o.inputs[1].default_value = loc; o.inputs[2].default_value = rot; o.inputs[3].default_value = sc if hasattr(sc, '__len__') else (sc,) * 3; return o.outputs[0]

    def noise(s, v, sc=5, det=3, rough=.55, dist=0, col=False):
        o = s.n('ShaderNodeTexNoise'); s.put(o.inputs['Vector'], v); s.put(o.inputs['Scale'], sc); s.put(o.inputs['Detail'], det); s.put(o.inputs['Roughness'], rough); s.put(o.inputs['Distortion'], dist); return o.outputs['Color' if col else 0]

    def voro(s, v, sc=5, feat='F1', rand=1.0, out='Distance'):
        o = s.n('ShaderNodeTexVoronoi', feature=feat); s.put(o.inputs['Vector'], v); s.put(o.inputs['Scale'], sc); s.put(o.inputs['Randomness'], rand); return o.outputs[out]

    def wave(s, v, sc=5, dist=0, det=2, dirn='X', dsc=1):
        o = s.n('ShaderNodeTexWave', bands_direction=dirn); s.put(o.inputs['Vector'], v); s.put(o.inputs['Scale'], sc); s.put(o.inputs['Distortion'], dist); s.put(o.inputs['Detail'], det); s.put(o.inputs['Detail Scale'], dsc); return o.outputs[1]

    def math(s, op, a, b=None, c=None, clamp=False):
        o = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.put(o.inputs[0], a); s.put(o.inputs[1], b); s.put(o.inputs[2], c); return o.outputs[0]

    def rng(s, v, a, b, c=0.0, d=1.0, smooth=False):
        o = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
        for i, x in enumerate((v, a, b, c, d)): s.put(o.inputs[i], x)
        return o.outputs[0]

    def mix(s, f, a, b, mode='MIX'):
        o = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(o.inputs[0], f); s.put(o.inputs[6], a); s.put(o.inputs[7], b); return o.outputs[2]

    def ramp(s, f, stops, interp='LINEAR'):
        o = s.n('ShaderNodeValToRGB'); o.color_ramp.interpolation = interp; s.put(o.inputs[0], f); e = o.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = lin(c) if isinstance(c, str) else c
        return o.outputs[0]

    def img(s, name, v, interp='Linear', ext='REPEAT', data=False):
        o = s.n('ShaderNodeTexImage', interpolation=interp, extension=ext); p = tex(name) if not name.endswith('_h') else __import__('flat_params').TEX + '/' + name + '.png'
        o.image = bpy.data.images.load(p, check_existing=True)
        if data: o.image.colorspace_settings.name = 'Non-Color'
        s.put(o.inputs[0], v); return o.outputs[0]

    def bump(s, h, st=.3, d=.002, nrm=None):
        o = s.n('ShaderNodeBump'); s.put(o.inputs['Strength'], st); s.put(o.inputs['Distance'], d); s.put(o.inputs['Height'], h); s.put(o.inputs['Normal'], nrm); return o.outputs[0]

    def attr(s, name, out='Fac'): return s.n('ShaderNodeAttribute', attribute_name=name).outputs[out]
    def rand(s): return s.n('ShaderNodeObjectInfo').outputs['Random']
    def facing(s, b=.3):
        o = s.n('ShaderNodeLayerWeight'); o.inputs[0].default_value = b; return o.outputs['Facing']
    def sep(s, v):
        o = s.n('ShaderNodeSeparateXYZ'); s.put(o.inputs[0], v); return o.outputs

    def shade(s, col, warm='#6b2f22', k=.75):
        """multiply the creases (1-ao) with a warm dark tone; meshes without the layer give 0 = no change"""
        d = s.attr('crease'); return s.mix(s.math('MULTIPLY', d, k, clamp=True), col, s.mix(1.0, col, warm, 'MULTIPLY'))

    def pbr(s, col, rough=.5, nrm=None, crease=True, **k):
        o = s.n('ShaderNodeBsdfPrincipled'); s.put(o.inputs['Base Color'], s.shade(col) if crease else col); s.put(o.inputs['Roughness'], rough); s.put(o.inputs['Normal'], nrm)
        for a, v in k.items():
            a = dict(coat='Coat Weight', coat_r='Coat Roughness', sheen='Sheen Weight', sheen_r='Sheen Roughness', sheen_t='Sheen Tint', spec='Specular IOR Level', metal='Metallic', sss='Subsurface Weight', sss_r='Subsurface Radius', sss_s='Subsurface Scale', em='Emission Color', em_s='Emission Strength', trans='Transmission Weight', ior='IOR', alpha='Alpha').get(a, a)
            s.put(o.inputs[a], v)
        return o.outputs[0]

    def mixs(s, f, a, b):
        o = s.n('ShaderNodeMixShader'); s.put(o.inputs[0], f); s.put(o.inputs[1], a); s.put(o.inputs[2], b); return o.outputs[0]
    def transl(s, col, nrm=None):
        o = s.n('ShaderNodeBsdfTranslucent'); s.put(o.inputs[0], col); s.put(o.inputs[1], nrm); return o.outputs[0]
    def emit(s, col, st=1.0):
        o = s.n('ShaderNodeEmission'); s.put(o.inputs[0], col); s.put(o.inputs[1], st); return o.outputs[0]

    def done(s, sh):
        s.put(s.out.inputs[0], sh); s.m.cycles.emission_sampling = 'NONE'; return s.m


def cached(f):
    def g(*a, **k):
        name = 'fl_' + f.__name__ + ''.join('_' + str(x).replace('#', '') for x in a) + ''.join(f'_{x}{y}' for x, y in sorted(k.items()))
        name = name[:60]
        m = bpy.data.materials.get(name)
        return m if m else f(name, *a, **k)
    g.__name__ = f.__name__; return g


# ------------------------------------------------------------------ hard surfaces
@cached
def wood(name, a='#8d5a30', b='#c98f55', sc=1.0, rough=.42, coat=.25):
    s = N(name); v = s.map(s.uv(), (1.3 * sc, 14 * sc, 1)); v2 = s.map(s.uv(), (3 * sc, 90 * sc, 1))
    off = s.n('ShaderNodeVectorMath', operation='ADD'); s.put(off.inputs[0], v)
    r = s.n('ShaderNodeCombineXYZ'); s.put(r.inputs[2], s.math('MULTIPLY', s.rand(), 20)); s.put(off.inputs[1], r.outputs[0]); v = off.outputs[0]
    ring = s.noise(v, 1.6, 4, .55, 1.2); fine = s.noise(v2, 3, 2, .6)
    f = s.math('ADD', s.math('MULTIPLY', s.rng(ring, .28, .72), .8), s.math('MULTIPLY', s.rng(fine, .3, .7), .25))
    col = s.ramp(f, [(0.05, a), (.45, s_mid(a, b)), (1.0, b)])
    return s.done(s.pbr(col, s.rng(fine, .2, .8, rough + .08, rough - .06), s.bump(fine, .25, .0006), coat=coat, coat_r=.28))


def s_mid(a, b):
    A, B = lin(a), lin(b); return tuple(x * .5 + y * .5 for x, y in zip(A, B))


@cached
def paint(name, col='#f7f0e4', rough=.38, var=.06, coat=.15):
    """brushed enamel paint"""
    s = N(name); v = s.uv(); n = s.noise(s.obj(), 3.5, 3); br = s.noise(s.map(v, (4, 120, 1)), 2, 2)
    c = s.mix(s.rng(n, .3, .7), lin(col, 1 - var * 1.6), lin(col, 1 + var))
    return s.done(s.pbr(c, s.rng(n, .3, .7, rough + .07, rough - .04), s.bump(br, .22, .0006), coat=coat, coat_r=.2))


@cached
def plaster(name, col='#f5ecdd'):
    s = N(name); n = s.noise(s.obj(), 2, 4); f = s.noise(s.obj(), 60, 3)
    return s.done(s.pbr(s.mix(s.rng(n, .3, .7), lin(col, .93), lin(col, 1.03)), .85, s.bump(f, .15, .002), spec=.25))


@cached
def wallpaper(name):
    s = N(name); v = s.map(s.uv(), (1 / .60, 1 / .60, 1)); c = s.img('wallpaper', v); h = s.noise(s.map(s.uv(), (500, 130, 1)), 1, 1)
    sheen = s.noise(s.obj(), .7, 2)
    c = s.mix(s.rng(sheen, .35, .7), c, s.mix(1.0, c, (0.90, .88, .90, 1), 'MULTIPLY'))
    return s.done(s.pbr(c, .72, s.bump(h, .12, .0008), spec=.3))


@cached
def parquet(name):
    s = N(name); tex('parquet'); v = s.map(s.uv(), (1 / 1.5,) * 3, (0, 0, math.pi / 4)); c = s.img('parquet', v); h = s.img('parquet_h', v, data=True)
    big = s.noise(s.obj(), 1.1, 3); c = s.mix(s.rng(big, .3, .7), s.mix(1.0, c, (.86, .83, .82, 1), 'MULTIPLY'), c)
    wear = s.noise(s.map(s.obj(), (6, 6, 6)), 1.5, 4, .6)
    return s.done(s.pbr(c, s.rng(wear, .3, .75, .24, .42), s.bump(h, .35, .0022), coat=.35, coat_r=.18, spec=.45))


@cached
def tiles(name):
    s = N(name); tex('tiles'); v = s.map(s.uv(), (1 / .48,) * 3); c = s.img('tiles', v); h = s.img('tiles_h', v, data=True); n = s.noise(s.obj(), 8, 2)
    hh = s.math('ADD', h, s.math('MULTIPLY', n, .25)); g = s.rng(h, .0, .15, .8, .12)
    return s.done(s.pbr(c, g, s.bump(hh, .5, .003), coat=.5, coat_r=.06))


@cached
def ceramic(name, col='#fff6ea', rim=None, spot=0.0, rough=.16):
    """glazed: soft pooling of the glaze, optional coloured band at the UV top"""
    s = N(name); n = s.noise(s.obj(), 14, 3); c = s.mix(s.rng(n, .3, .7), lin(col, .90), lin(col, 1.03))
    if spot: c = s.mix(s.rng(s.voro(s.obj(), 160), .12, .08), c, lin(col, .45))
    return s.done(s.pbr(c, rough, s.bump(s.noise(s.obj(), 25, 2), .06, .002), coat=.6, coat_r=.05, sss=.05, sss_s=.01))


@cached
def metal(name, col='#c79a4e', rough=.3, brush=1):
    s = N(name); n = s.noise(s.obj(), 9, 3); b = s.noise(s.map(s.uv(), (8, 900, 1)), 1, 1)
    c = s.mix(s.rng(n, .3, .75), lin(col, .78), lin(col, 1.05))
    return s.done(s.pbr(c, s.rng(n, .25, .75, rough - .07, rough + .12), s.bump(b, .10 * brush, .0004), metal=1.0))


@cached
def enamel(name, col='#c8703a', rough=.18):
    """enamel pots and glossy lacquer"""
    s = N(name); n = s.noise(s.obj(), 7, 3); c = s.mix(s.rng(n, .3, .7), lin(col, .82), lin(col, 1.06))
    return s.done(s.pbr(c, rough, s.bump(s.noise(s.obj(), 30, 2), .05, .001), coat=.8, coat_r=.06))


@cached
def glass(name, tint='#f4fbfa', amount=1.0):
    """thin glass without caustic noise: see-through for shadows, fresnel gloss for the eye"""
    s = N(name); t = s.n('ShaderNodeBsdfTransparent'); s.put(t.inputs[0], tint); g = s.n('ShaderNodeBsdfAnisotropic'); s.put(g.inputs[0], (1, 1, 1, 1)); s.put(g.inputs[1], .02)
    f = s.n('ShaderNodeFresnel'); f.inputs[0].default_value = 1.45; lp = s.n('ShaderNodeLightPath')
    k = s.math('MULTIPLY', f.outputs[0], s.math('SUBTRACT', 1, lp.outputs['Is Shadow Ray'])); k = s.math('MULTIPLY', k, amount, clamp=True)
    return s.done(s.mixs(k, t.outputs[0], g.outputs[0]))


@cached
def jar(name, tint='#e9f4f0'):
    """thicker glass for cups and jars"""
    s = N(name); t = s.n('ShaderNodeBsdfTransparent'); e = s.facing(.35); s.put(t.inputs[0], s.mix(s.math('POWER', e, 2.5), tint, lin(tint, .62)))
    g = s.n('ShaderNodeBsdfAnisotropic'); s.put(g.inputs[1], .03); f = s.n('ShaderNodeFresnel'); f.inputs[0].default_value = 1.5; lp = s.n('ShaderNodeLightPath')
    return s.done(s.mixs(s.math('MULTIPLY', f.outputs[0], s.math('SUBTRACT', 1, lp.outputs['Is Shadow Ray'])), t.outputs[0], g.outputs[0]))


@cached
def juice(name, col='#b9473f'):
    """drink in a glass: light comes through"""
    s = N(name); return s.done(s.mixs(.55, s.pbr(col, .08, coat=.5, coat_r=.03), s.transl(lin(col, 1.9))))


# ------------------------------------------------------------------ cloth, paper
@cached
def cloth(name, col='#3f7f83', weave=420, sheen=.35, var=.12, rough=.85, bump=.5):
    s = N(name); v = s.uv(); a = s.wave(s.map(v, (1, 1, 1)), weave / 6.2, 1.5, 1, 'X', 3); b = s.wave(s.map(v, (1, 1, 1)), weave / 6.2, 1.5, 1, 'Y', 3)
    th = s.math('MULTIPLY', s.math('ADD', a, b), .5); n = s.noise(s.obj(), 5, 4, .6); f = s.noise(s.map(v, (60, 60, 1)), 3, 3)
    c = s.mix(s.rng(n, .28, .72), lin(col, 1 - var), lin(col, 1 + var)); c = s.mix(s.math('MULTIPLY', s.rng(f, .35, .7), .35), c, s.mix(1.0, c, lin(col, .6), 'OVERLAY'))
    c = s.mix(s.math('MULTIPLY', th, .22), c, lin(col, 1.45))
    return s.done(s.pbr(c, rough, s.bump(th, bump, .0009, s.bump(n, .12, .004)), sheen=sheen, sheen_r=.45, sheen_t=lin(col, 1.6)[:3] + (1,), spec=.25))


@cached
def velvet(name, col='#3f7f83', var=.14):
    """sofa cover: short pile, lighter at grazing angles, brushed patches"""
    s = N(name); n = s.noise(s.obj(), 4.5, 4, .6, .6); f = s.noise(s.obj(), 260, 2); e = s.facing(.45)
    c = s.mix(s.rng(n, .3, .7), lin(col, 1 - var * 1.3), lin(col, 1 + var)); c = s.mix(s.math('MULTIPLY', s.math('POWER', e, 2.2), .55), c, lin(col, 2.1)); c = s.mix(s.math('MULTIPLY', s.rng(f, .4, .7), .18), c, lin(col, .55))
    return s.done(s.pbr(c, .9, s.bump(f, .35, .0012, s.bump(n, .10, .006)), sheen=.55, sheen_r=.35, sheen_t=lin(col, 2.0)[:3] + (1,), spec=.15))


@cached
def print_cloth(name, pic='curtain', size=.5, sheen=.3, bump=.35, transl=0.0, rough=.85):
    """a painted pattern on woven cloth; size = repeat in metres (UV in metres)"""
    s = N(name); v = s.uv(); c = s.img(pic, s.map(v, (1 / size,) * 3)); w = s.noise(s.map(v, (900, 900, 1)), 1, 1); n = s.noise(s.obj(), 4, 3)
    c = s.mix(s.rng(n, .3, .7), s.mix(1.0, c, (.84, .80, .82, 1), 'MULTIPLY'), c); nb = s.bump(w, bump, .0008)
    b = s.pbr(c, rough, nb, sheen=sheen, sheen_r=.4, spec=.2)
    return s.done(s.mixs(transl, b, s.transl(c, nb)) if transl else b)


@cached
def knit(name, col='#d99a3d', col2=None, rows=.018):
    """chunky knitted plait rows"""
    s = N(name); v = s.uv(); x, y, _ = s.sep(v); f = s.math('FRACT', s.math('DIVIDE', x, rows)); k = s.math('ABSOLUTE', s.math('SUBTRACT', f, .5))
    g = s.math('FRACT', s.math('ADD', s.math('DIVIDE', y, rows * .8), s.math('MULTIPLY', k, 1.3))); h = s.math('SINE', s.math('MULTIPLY', g, math.pi)); h2 = s.math('SINE', s.math('MULTIPLY', s.math('MULTIPLY', k, 2), math.pi))
    hh = s.math('MULTIPLY', s.math('POWER', h, .6), s.math('POWER', h2, .5)); c = s.mix(hh, lin(col, .5), lin(col, 1.12))
    if col2: c = s.mix(s.math('GREATER_THAN', s.math('FRACT', s.math('DIVIDE', y, .16)), .72), c, s.mix(hh, lin(col2, .5), lin(col2, 1.1)))
    return s.done(s.pbr(c, .95, s.bump(hh, .9, .004), sheen=.5, sheen_r=.5, spec=.15))


@cached
def paper(name, col='#b4506a', transl=.25, var=.06, rough=.82):
    """coloured craft paper: fibres, slight wear, light shines through"""
    s = N(name); v = s.uv(); f = s.noise(s.map(s.obj(), (160, 160, 160)), 1, 4, .7); n = s.noise(s.obj(), 9, 3); fib = s.noise(s.map(v, (30, 700, 1)), 1, 2)
    c = s.mix(s.rng(n, .3, .7), lin(col, 1 - var), lin(col, 1 + var)); c = s.mix(s.math('MULTIPLY', s.rng(f, .55, .8), .22), c, lin(col, 1.7)); nb = s.bump(s.math('ADD', f, fib), .25, .0005)
    b = s.pbr(c, rough, nb, spec=.3, sheen=.12)
    return s.done(s.mixs(transl, b, s.transl(c, nb)) if transl else b)


@cached
def picture(name, pic, rough=.55, bump=.25):
    """a painting or a printed page on UV 0..1"""
    s = N(name); v = s.uv(); c = s.img(pic, v, ext='EXTEND'); n = s.noise(s.map(v, (500, 500, 1)), 1, 2)
    return s.done(s.pbr(c, rough, s.bump(n, bump, .0005), spec=.3, crease=False))


@cached
def rug(name):
    s = N(name); v = s.uv(); c = s.img('rug', v, ext='EXTEND'); n = s.noise(s.obj(), 320, 2); w = s.wave(s.obj(), 60, .8, 2, 'Y', 6); big = s.noise(s.obj(), 2.5, 3)
    c = s.mix(s.rng(big, .3, .7), s.mix(1.0, c, (.84, .8, .82, 1), 'MULTIPLY'), c); c = s.mix(s.math('MULTIPLY', s.rng(n, .4, .65), .30), c, s.mix(1.0, c, (.45, .4, .42, 1), 'MULTIPLY'))
    return s.done(s.pbr(c, .95, s.bump(n, .8, .004, s.bump(w, .35, .002)), sheen=.4, sheen_r=.5, spec=.12))


# ------------------------------------------------------------------ light and leaves
@cached
def shade(name, col='#f2c98a', hot='#ffdf9e', power=2.6):
    """lit lampshade: brighter in the middle of its height (UV v 0..1), pleats stay visible; 'power' is animated by light_rig"""
    s = N(name); v = s.uv(); x, y, _ = s.sep(v); w = s.noise(s.map(s.obj(), (90, 90, 400)), 1, 2)
    g = s.math('SINE', s.math('MULTIPLY', s.rng(y, 0, 1, .12, .92), math.pi)); k = s.n('ShaderNodeValue'); k.name = k.label = 'power'; k.outputs[0].default_value = power
    c = s.mix(g, lin('#e08a3c'), lin(hot)); st = s.math('MULTIPLY', s.math('MULTIPLY', s.rng(g, 0, 1, .28, 1.0), s.rng(w, .3, .7, .88, 1.06)), k.outputs[0]); cr = s.attr('crease'); st = s.math('MULTIPLY', st, s.rng(cr, 0, 1, 1, .5))
    return s.done(s.pbr(s.mix(s.rng(w, .3, .7), lin(col, .85), lin(col, 1.05)), .9, s.bump(w, .3, .0008), em=c, em_s=st, sheen=.2, spec=.2))


@cached
def glow(name, col='#ffcf87', power=6.0):
    s = N(name); k = s.n('ShaderNodeValue'); k.name = k.label = 'power'; k.outputs[0].default_value = power
    return s.done(s.emit(col, k.outputs[0]))


@cached
def foliage(name, a='#4b6a3c', b='#7d9a55', transl=.35, rough=.45, vein=9):
    """leaves with UV: u across 0..1 (mid vein at .5), v along"""
    s = N(name); v = s.uv(); x, y, _ = s.sep(v); d = s.math('ABSOLUTE', s.math('SUBTRACT', x, .5)); r = s.attr('tone')
    side = s.math('FRACT', s.math('SUBTRACT', s.math('MULTIPLY', y, vein), s.math('MULTIPLY', d, vein * .55))); vn = s.math('MAXIMUM', s.rng(d, .035, .012), s.math('MULTIPLY', s.rng(s.math('ABSOLUTE', s.math('SUBTRACT', side, .5)), .07, .0), .55))
    c = s.mix(s.rng(s.math('ADD', s.noise(s.obj(), 20, 2), s.math('MULTIPLY', r, .5)), .3, 1.05), a, b); c = s.mix(s.math('MULTIPLY', vn, .5), c, lin(b, 1.5)); nb = s.bump(vn, -.4, .001)
    b_ = s.pbr(c, rough, nb, spec=.4)
    return s.done(s.mixs(transl, b_, s.transl(s.mix(.5, c, b), nb)))
