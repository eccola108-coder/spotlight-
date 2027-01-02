"""Puts one person in one outfit together as a list of parts (plain numpy, no Blender): meshes, weights, paint."""
import numpy as np, hashlib, inspect, os, pickle
import chars_params as CP, chars_sdf, chars_face, chars_body, chars_cloth, chars_hair
from chars_sdf import *
from chars_face import Face, FaceParts, paint_skin, srgb, mixc, _S
from chars_body import Body, unit, V3, MIR, FING
from chars_cloth import *
import chars_hair as HR

CACHE = os.environ.get('CHARS_CACHE', '/tmp/claude-0/s/884561866319/scratchpad/work/chars/cache/')
QUALITY = float(os.environ.get('CHARS_Q', '1.0'))      # >1 = coarser and faster


def cached(key, fn, *deps):
    """deps: modules / values whose text decides whether the stored part is still right"""
    os.makedirs(CACHE, exist_ok=True); m = hashlib.md5()
    for d in deps: m.update((inspect.getsource(d) if inspect.ismodule(d) or inspect.isclass(d) or inspect.isfunction(d) else repr(d)).encode())
    m.update(repr(QUALITY).encode()); f = f'{CACHE}{key}_{m.hexdigest()[:10]}.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    r = fn(); pickle.dump(r, open(f, 'wb'), 4); return r


def one_bone(body, n, *bw):
    W = np.zeros((n, len(body.bones)), F)
    for b, w in bw: W[:, body.bi[b]] = w
    return W


class Person:
    def __init__(s, name, outfit):
        s.name, s.outfit = name, outfit; s.p = CP.PEOPLE[name]; s.fp = s.p['face']
        s.face = Face(s.fp); s.fparts = FaceParts(s.face); s.body = Body(s.p); s.skull = HR.Skull(s.face)
        s.H, s.hc = s.p['H'], np.array(s.p['head_c'], F); s.o = CP.OUTFITS[name][outfit]; s.parts = []; s.accs = []

    def h2w(s, X): return (X * s.H + s.hc).astype(F)
    def w2h(s, P): return ((P - s.hc) / s.H).astype(F)

    def add(s, name, V, Q, W, mat, uv=None, col=None, attrs=None, corr=0, kind=None):
        s.parts.append(dict(name=name, V=np.asarray(V, F), Q=np.asarray(Q, np.int32), W=W, mat=mat, uv=uv, col=col, attrs=attrs or {}, corr=corr, kind=kind))
        return s.parts[-1]

    # -------------------------------------------------------------- skin
    def head_skin(s):
        b, f, H, hc = s.body, s.face, s.H, s.hc; top = s.top
        def sdf(P):
            q = (P - hc) / H
            return smin(np.where(q[:, 2] > -.75, f.sdf(q) * H, 9.), b.trunk(P), .045)
        def run():
            z0 = b.j['neck'][2] - s.o.get('bare', .055)
            X, Q = mesh(sdf, (-.52 * H - .0, hc[1] - .58 * H, z0), (.52 * H, hc[1] + .56 * H, hc[2] + .53 * H), .0066 * H * QUALITY, relax=3)
            return X, Q
        X, Q = cached(f'{s.name}_{s.outfit}_head', run, chars_sdf, Face, Body, s.fp, s.p['body'], s.p['H'], s.p['head_c'], s.o.get('bare'))
        # drop what the clothes hide
        q = (X - top.neckc) @ top.neckR; rx, ry = top.g['neck_r']
        rho = np.sqrt((q[:, 0] / rx) ** 2 + (q[:, 1] / ry) ** 2)
        keep = ~((top.outer(X)[0] < -.004) & (rho > 1.0)) & (X[:, 2] > X[:, 2].min() + .004)
        X, Q = submesh(X, Q, keep)
        C, ins = paint_skin(f, s.w2h(X), **s.p.get('paint', {}), skin=s.p['skin'])
        # the neck: warm shadow under the chin
        h = s.w2h(X); C = mixc(C, srgb('#b5644c'), .30 * sm(-.42, -.56, h[:, 2]) * sm(-.95, -.62, h[:, 2]) * sm(.3, -.2, h[:, 1]))
        fr = np.exp(-(((np.abs(h[:, 0]) - .15) / .11) ** 2 + ((h[:, 2] + .16) / .06) ** 2)) + np.exp(-((h[:, 0] / .07) ** 2 + ((h[:, 2] + .13) / .05) ** 2))
        W = b.weights(X)
        hd = sm(-.60, -.46, h[:, 2])[:, None]; hh = np.zeros_like(W); hh[:, b.bi['head']] = 1       # the whole skull is rigid
        W = W * (1 - hd) + hh * hd
        s.add('head', X, Q, W, 'skin', col=C, attrs=dict(rest=X, wet=ins, freckle=np.clip(fr, 0, 1) * (h[:, 1] < -.2)), kind='face')
        s.parts[-1]['head_rest'] = h

    def hands(s):
        b = s.body; H = b.H; long = s.o.get('forearm', False); el = (b.j['forearm.L'] - b.j['hand.L']) @ b.hf / H
        ar = s.p['body']['arm_r']
        def sdf(P):
            d = b.hand_local(P)
            if long:
                e = chain(P, [np.array([0, el[1], 0]), np.array([0, el[1] * .6, 0]), np.array([0, -.02, 0])], [ar[2] / H, ar[3] / H, .125], .02); d = smin(d, e, .08)
            return d
        y0 = el[1] * .93 if long else -.5
        X, Q = cached(f'{s.name}_hand{int(long)}', lambda: mesh(sdf, (-.5, y0, -.3), (.65, 1.2, .42), .0105 * QUALITY, relax=3), chars_sdf, Body, s.p['body'], long)
        nl = b.nails(X); C = np.tile(srgb(s.p['skin']), (len(X), 1)); W1 = srgb('#d9745a')
        kn = np.zeros(len(X), F)
        for k in FING:
            for i, a in ((0, .5), (1, .7), (3, 1.0)): kn = np.maximum(kn, a * np.exp(-((np.linalg.norm(X - b.fj[k][i], axis=1)) / .085) ** 2))
        C = mixc(C, W1, .30 * kn); C = mixc(C, srgb('#f6b9a4'), .75 * nl); C = mixc(C, W1, .14 * (X[:, 2] > .05))
        for S, sg in (('L', 1), ('R', -1)):
            V = ((X * H) @ b.hf.T + b.j['hand.L']) * np.array([sg, 1, 1], F); q = Q if sg > 0 else Q[:, ::-1]
            s.add(f'hand{S}', V, q, b.hand_weights(X, S), 'skin', col=C, attrs=dict(rest=V, wet=nl * .8, freckle=np.zeros(len(V))), corr=3)

    def legs(s):
        b = s.body; L = s.o['legs']; j = b.j; C0 = j['foot.L']; fl = s.p['body']['foot']
        ztop = L['top']
        def sdf(P):
            Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0])
            d = b.legs(P); ft = capsule(Q, C0 + V3(0, .01, -.028), C0 + V3(.012, -.36 * fl, -.040), .024, .020); d = smin(d, ft, .03)
            if L.get('sock_z'):
                z = P[:, 2]; d = np.where(z < L['sock_z'] + .004, d - .0022, d) - .0035 * np.exp(-((z - L['sock_z'] + .006) / .006) ** 4)
            return smax(d, P[:, 2] - ztop, .004)
        X, Q = cached(f'{s.name}_{s.outfit}_legs', lambda: mesh(sdf, (-.17, -.13, .012), (.17, .12, ztop + .01), .0036 * QUALITY, relax=2, keep_largest=False), chars_sdf, Body, s.p['body'], L)
        if L['mat'] == 'skin':
            C = np.tile(srgb(s.p['skin']), (len(X), 1)); kz = j['shin.L'][2]
            C = mixc(C, srgb('#d9745a'), .30 * np.exp(-((X[:, 2] - kz) / .028) ** 2) * (X[:, 1] < j['shin.L'][1]))
            if L.get('sock_z'): C = np.where((X[:, 2] < L['sock_z'])[:, None], srgb(L['col']), C)
        else: C = np.tile(srgb(L['col']), (len(X), 1))
        Qa = X.copy(); Qa[:, 0] = np.abs(Qa[:, 0]); ph = np.arctan2(Qa[:, 1] - C0[1], Qa[:, 0] - j['shin.L'][0]); per = np.full(len(X), .04 * 2 * np.pi)
        uv = uv_loops(Q, (X[:, 0] > 0).astype(int), ph * .04, X[:, 2], per)
        s.add('legs', X, Q, b.weights(X, part='leg'), L['mat'], uv=uv, col=C, attrs=dict(rest=X, wet=np.zeros(len(X)), freckle=np.zeros(len(X)), rib=np.zeros(len(X))), corr=4)

    def shoes(s):
        b = s.body; o = s.o['shoe']; L = s.p['body']['foot']; C0 = b.j['foot.L']; sh = Shoe(o['kind'], L * o.get('size', 1.08), o.get('w', 1.0)); l = sh.L
        X, Q = cached(f'{s.name}_{o["kind"]}', lambda: mesh(sh.sdf, (-.30 * l, -.78 * l, -.006), (.30 * l, .40 * l, .82 * l), .0024 * QUALITY, relax=2, keep_largest=True), chars_sdf, Shoe, L, o)
        z = X[:, 2]; col = np.tile(srgb(o['col']), (len(X), 1)); st = dict(maryjane=.085, sneaker=.125, pump=.045, slipper=.07, boot=.10)[o['kind']] * l
        if o['kind'] != 'pump': col = mixc(col, srgb(o.get('sole', '#5a3a2a')), sm(st * 1.10, st * 1.0, z))
        col = mixc(col, srgb(o['col']) * .55, .5 * sm(.06, .0, z / l - .09) * (z > st * 1.05))
        if o['kind'] == 'sneaker':
            lace = np.zeros(len(X)); yy = X[:, 1] / l
            for i in range(4):
                y0 = (-.36 + .085 * i) * l; z0 = H_at(sh, 'sneaker', y0 / l) + .012 * l
                for sg in (-1, 1): lace = np.maximum(lace, capsule(X, (sg * .085 * l, y0, z0 - .035 * l), (0, y0 - .012 * l, z0), .019 * l) < .001)
            col = mixc(col, srgb('#f4ead9'), lace * 1.0)
            cap = np.sqrt((X[:, 0] / .2 / l) ** 2 + ((yy + .70) / .22) ** 2) - 1; col = mixc(col, srgb('#f4ead9'), sm(.02, -.06, cap) * (z > st))
        Z = rot(rz=o.get('out', 7)).astype(F)
        for S, sg in (('L', 1), ('R', -1)):
            V = (X @ Z.T + np.array([C0[0], C0[1] - .01, 0], F)) * np.array([sg, 1, 1], F); q = Q if sg > 0 else Q[:, ::-1]
            s.add(f'shoe{S}', V, q, one_bone(b, len(V), (f'foot.{S}', 1)), o.get('mat', 'leather'), col=col, attrs=dict(rest=V))

    # -------------------------------------------------------------- clothes
    def top_part(s):
        g = s.o['top']; t = s.top; b = s.body; lo = (-.42 * 1, -.20, g['hem'] - .012); wx = b.j['hand.L'][0] + .05
        X, Q = cached(f'{s.name}_{s.outfit}_top', lambda: mesh(t.sdf, (-wx, -.22, min(g['hem'] - .012, t.C[2] - .05 if t.end > .6 else 9)), (wx, .22, b.j['neck'][2] + .09), g.get('vox', .0036) * QUALITY, relax=2), chars_sdf, Top, Body, g, s.p['body'])
        part, u, v, per = t.uv(X); uv = uv_loops(Q, part, u, v, per)
        d, l, ph = t.outer(X); LT = t.L1 + t.L2; on = part > 0; rb = g.get('rib', .03)
        col = np.tile(srgb(g['col']), (len(X), 1)); z = X[:, 2]
        rib = np.where(on, sm(LT * t.end - rb - .002, LT * t.end - rb + .002, l), sm(g['hem'] + rb + .002, g['hem'] + rb - .002, z)) if rb else np.zeros(len(X), F)
        q = (X - t.neckc) @ t.neckR; rho = (np.sqrt((q[:, 0] / g['neck_r'][0]) ** 2 + (q[:, 1] / g['neck_r'][1]) ** 2) - 1) * min(g['neck_r'])
        nk = sm(.012, .007, np.abs(rho)) * (np.abs(q[:, 2] - g.get('collar_z', 0)) < g.get('collar_h', 0) + .012) * (g.get('collar_h', 0) > 0) * (~on)
        rib = np.maximum(rib, nk) if g.get('collar_rib', 1) else rib
        if g.get('band_col'): col = mixc(col, srgb(g['band_col']), rib)
        elif g.get('collar_col'): col = mixc(col, srgb(g['collar_col']), nk)
        for st in g.get('stripes', []):           # (z, half width, colour) round body and sleeves, sleeves at the same height
            zz, hw, c = st; w = sm(hw + .0012, hw - .0012, np.abs(z - zz)) * (1 - rib); col = mixc(col, srgb(c), w)
        W = b.weights(X)
        s.add('top', X, Q, W, g['mat'], uv=uv, col=col, attrs=dict(rest=X, rib=rib), corr=g.get('corr', 6)); return X

    def skirt_part(s):
        g = s.o['skirt']; b = s.body; V, Q, uv, qq, per = Skirt(g).build(seed=3)
        z = V[:, 2]; hz = b.j['thigh.L'][2]
        sk = sm(g['top'] - .03, g['hem'] + .02, z) * g.get('legw', .62)
        W = b.weights(V, skirt=sk)
        for S in 'LR': W[:, b.bi[f'upperarm.{S}']] = 0; W[:, b.bi[f'forearm.{S}']] = 0; W[:, b.bi[f'hand.{S}']] = 0
        W /= W.sum(1, keepdims=True)
        L = uv[Q]; ref = L[:, :1, 0]; L[:, :, 0] -= np.round((L[:, :, 0] - ref) / per) * per
        col = np.tile(srgb(g['col']), (len(V), 1)); ln = qq * (g['top'] - g['hem'])
        for a, w, c in g.get('bands', []): col = mixc(col, srgb(c), sm(w + .001, w - .001, np.abs((g['top'] - g['hem']) - ln - a)))
        s.add('skirt', V, Q, W, g['mat'], uv=L, col=col, attrs=dict(rest=V, rib=np.zeros(len(V))), corr=0)

    def trousers_part(s):
        g = s.o['trousers']; b = s.body; t = Trousers(b, g)
        X, Q = cached(f'{s.name}_{s.outfit}_trs', lambda: mesh(t.sdf, (-.20, -.17, g['hem'] - .01), (.20, .17, g['top'] + .01), .0036 * QUALITY, relax=2), chars_sdf, Trousers, Body, g, s.p['body'])
        part, u, v, per = t.uv(X); uv = uv_loops(Q, part, u, v, per)
        s.add('trousers', X, Q, b.weights(X, part='leg'), g['mat'], uv=uv, col=np.tile(srgb(g['col']), (len(X), 1)), attrs=dict(rest=X, rib=np.zeros(len(X))), corr=6)

    # -------------------------------------------------------------- hair
    def hair(s):
        st = s.p.get('hair_style', s.name); fn = getattr(HR, st + '_hair'); b = s.body
        bag, line = fn(s.skull, party=s.outfit == 'party'); X, Q, uv, sh = bag.out(); V = s.h2w(X)
        W = one_bone(b, len(V), ('head', 1)); lo = s.p.get('hair_free', None)
        if lo:                                     # long hair follows the chest further down
            w = sm(lo[0], lo[1], X[:, 2]); W[:, b.bi['head']] = 1 - w; W[:, b.bi['chest']] = w
        s.add('hair', V, Q, W, 'hair', uv=uv[Q], attrs=dict(shade=sh, rest=V)); s.hairline = line
        for nm, (V, Q, mat, col, bone) in getattr(bag, 'extra', {}).items():
            V = s.h2w(V); w = one_bone(b, len(V), *bone) if isinstance(bone, (list, tuple)) else one_bone(b, len(V), (bone, 1))
            s.add(nm, V, Q, w, mat, col=np.tile(srgb(col), (len(V), 1)), attrs=dict(rest=V, rib=np.zeros(len(V))))

    def build(s):
        s.top = Top(s.body, s.o['top'])
        s.head_skin(); s.hands()
        if 'legs' in s.o: s.legs()
        s.shoes(); s.top_part()
        if 'skirt' in s.o: s.skirt_part()
        if 'trousers' in s.o: s.trousers_part()
        s.hair()
        import chars_extra; chars_extra.extras(s)
        return s
