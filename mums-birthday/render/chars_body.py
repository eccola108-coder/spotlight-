"""Body and hands as distance fields, the skeleton, and smooth skin weights computed from it (metres, rest pose:
arms about 50 degrees down, palms in). Character's left = +x, front = -y."""
import numpy as np
from chars_sdf import *

V3 = lambda *a: np.array(a, F)
MIR = np.array([-1, 1, 1], F)
FING = ('index', 'middle', 'ring', 'pinky')


def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)


class Body:
    def __init__(s, p):
        s.p = p; b = p['body']; s.b = b
        a = np.radians(b.get('arm_deg', 50))
        sh = V3(*b['shoulder']); d = V3(np.cos(a), 0.0, -np.sin(a))
        el = sh + d * b['upper'] + V3(0, 0.012, 0)
        d2 = unit(V3(np.cos(a) * 0.93, -0.16, -np.sin(a)))
        wr = el + d2 * b['fore']
        j = {'root': V3(0, 0, 0), 'hips': V3(0, 0.0, b['hips_z']), 'spine': V3(0, 0.005, b['spine_z']), 'chest': V3(0, 0.008, b['chest_z']),
             'neck': V3(*b['neck']), 'head': V3(*b['head'])}
        j['clav.L'] = V3(0.02, 0.0, sh[2] - 0.005); j['upperarm.L'] = sh; j['forearm.L'] = el.astype(F); j['hand.L'] = wr.astype(F)
        j['thigh.L'] = V3(*b['hip']); j['shin.L'] = V3(*b['knee']); j['foot.L'] = V3(*b['ankle'])
        # hand frame: f fingers, n out of the palm, t towards the thumb
        f = unit(d2); t = unit(V3(0.10, -1, 0) - f * (V3(0.10, -1, 0) @ f)); n = np.cross(f, t); n = n if n[0] < 0 else -n
        s.hf = np.stack([t, f, n], 1).astype(F)     # columns: thumb side, fingers, palm normal (left hand)
        H = b['hand']; s.H = H
        # finger joints in hand units (thumb side, along, normal)
        fx = dict(index=.225, middle=.075, ring=-.075, pinky=-.215); fy = dict(index=.50, middle=.525, ring=.505, pinky=.455)
        fl = dict(index=.43, middle=.475, ring=.435, pinky=.345); sp = dict(index=5, middle=1, ring=-4, pinky=-10)
        s.fr = dict(index=.070, middle=.072, ring=.069, pinky=.062)
        s.fj = {}
        for k in FING:
            A = np.radians(sp[k]); q = np.array([fx[k], fy[k], 0.0]); c = 0.0; pts = [q.copy()]
            for L_, bend in ((.43, 8), (.30, 12), (.27, 10)):
                c += np.radians(bend); q = q + fl[k] * L_ * np.array([np.sin(A) * np.cos(c), np.cos(A) * np.cos(c), np.sin(c)]); pts.append(q.copy())
            s.fj[k] = np.array(pts)
        s.fj['thumb'] = np.array([[.17, .13, .045], [.345, .300, .095], [.425, .455, .115], [.445, .585, .110]])
        for k, v in s.fj.items():
            for i in range(3): j[f'{k}{i + 1}.L'] = s.h2w(v[i])
        s.palm_c = s.h2w([0.03, 0.37, 0.155])        # where a held stick runs
        for k in list(j):
            if k.endswith('.L'): j[k[:-1] + 'R'] = j[k] * MIR
        s.j = {k: np.asarray(v, F) for k, v in j.items()}
        par = {'hips': 'root', 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
        for S in 'LR':
            par.update({f'clav.{S}': 'chest', f'upperarm.{S}': f'clav.{S}', f'forearm.{S}': f'upperarm.{S}', f'hand.{S}': f'forearm.{S}',
                        f'thigh.{S}': 'hips', f'shin.{S}': f'thigh.{S}', f'foot.{S}': f'shin.{S}'})
            for k in FING + ('thumb',):
                for i in (1, 2, 3): par[f'{k}{i}.{S}'] = f'hand.{S}' if i == 1 else f'{k}{i - 1}.{S}'
        s.par = par
        s.bones = ['root', 'hips', 'spine', 'chest', 'neck', 'head'] + [k for k in s.j if '.' in k and k[:4] in ('clav',)]
        order = ['root', 'hips', 'spine', 'chest', 'neck', 'head']
        for S in 'LR':
            order += [f'clav.{S}', f'upperarm.{S}', f'forearm.{S}', f'hand.{S}', f'thigh.{S}', f'shin.{S}', f'foot.{S}']
            for k in FING + ('thumb',): order += [f'{k}{i}.{S}' for i in (1, 2, 3)]
        s.bones = order; s.bi = {k: i for i, k in enumerate(order)}
        T = b['torso']; s.torso = Loft(T['z'], T['w'], T['f'], T['b'], n=T.get('n', 2.4), round_end=0.03)

    def h2w(s, q):
        """hand units -> world rest (left hand)"""
        q = np.asarray(q, float) * s.H
        wr = s.p['body']; 
        a = s._wr if hasattr(s, '_wr') else None
        return (s._wrist() + np.asarray(q) @ s.hf.T).astype(F)

    def _wrist(s):
        b = s.b; a = np.radians(b.get('arm_deg', 50)); sh = V3(*b['shoulder']); d = V3(np.cos(a), 0.0, -np.sin(a))
        el = sh + d * b['upper'] + V3(0, 0.012, 0); return el + unit(V3(np.cos(a) * 0.93, -0.16, -np.sin(a))) * b['fore']

    # ------------------------------------------------------------------ fields
    def arm(s, P, r=None):
        r = r or s.b['arm_r']; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); j = s.j
        A, B, C = j['upperarm.L'], j['forearm.L'], j['hand.L']
        return chain(Q, [A, (A + B) / 2, B, B + (C - B) * .4, C], r, 0.012)

    def legs(s, P, r=None):
        r = r or s.b['leg_r']; Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); j = s.j
        A, B, C = j['thigh.L'], j['shin.L'], j['foot.L']
        d = chain(Q, [A, (A + B) / 2, B, B + (C - B) * .35 + V3(0, .006, 0), C], r, 0.015)
        return d

    def trunk(s, P):
        """neck, chest and shoulders under the clothes"""
        Q = P.copy(); Q[:, 0] = np.abs(Q[:, 0]); j = s.j; b = s.b
        d = s.torso(P)
        nr = b['neck_r']
        nk = chain(P, [j['neck'] - V3(0, -0.006, 0.03), j['neck'] + V3(0, 0, .01), j['head'] + V3(0, 0, .03)], [nr * 1.18, nr, nr * 1.02], 0.01)
        tz = capsule(Q, j['neck'] + V3(.012, .010, .002), j['upperarm.L'] + V3(-.01, .004, .004), nr * .72, b['arm_r'][0] * .92)
        d = smin(d, tz, .035); d = smin(d, nk, .045)
        return d

    def hand_local(s, P):
        """P in hand units (left hand frame)"""
        fj = s.fj; d = None
        # palm: metacarpals melted into one pad
        for k, w0, r0, r1 in (('index', .085, .088, .092), ('middle', .03, .095, .092), ('ring', -.03, .092, .088), ('pinky', -.085, .080, .080)):
            e = capsule(P, (w0, .04, .0), fj[k][0] + np.array([0, -.02, -.006]), r0, r1); d = e if d is None else smin(d, e, .07)
        d = smin(d, ellipsoid(P, (.135, .215, .055), (.095, .165, .085), rot(rz=-22)), .06)          # thumb pad
        d = smin(d, ellipsoid(P, (-.135, .20, .045), (.062, .17, .065)), .05)
        d = smin(d, capsule(P, (0, -.55, 0), (0, .03, 0), .128, .112), .09)                            # wrist
        fd = None
        for k in FING:
            q = fj[k]; r = s.fr[k]
            e = chain(P, q, [r * 1.05, r * 1.0, r * .94, r * .80], .012)
            e = smin(e, ellipsoid(P, q[2] * .35 + q[3] * .65 + np.array([0, 0, .012]), (r * .84, r * 1.1, r * .84)), .02)
            fd = e if fd is None else smin(fd, e, .010)
        d = smin(d, fd, .055)
        q = fj['thumb']; r = .078
        e = chain(P, q, [r * 1.25, r * 1.08, r * 1.02, r * .82], .015)
        d = smin(d, e, .050)
        # shallow hollow of the palm
        d = smax(d, -ellipsoid(P, (.0, .33, .155), (.10, .13, .060)), .06)
        # nails: a small rim cut into the back of each fingertip
        return d

    def nails(s, X):
        """mask of the nails for paint, X in hand units"""
        m = np.zeros(len(X), F)
        for k in FING + ('thumb',):
            q = s.fj[k]; ax = unit(q[3] - q[2]); up = np.array([0, 0, -1.0]) if k != 'thumb' else unit([0.35, 0, -0.95])
            sd = unit(np.cross(ax, up)); up = np.cross(sd, ax); c = q[3] - ax * .010
            L = X - c; u, v, w = L @ ax, L @ sd, L @ up
            r = .062 if k != 'thumb' else .07
            e = np.sqrt(((u) / (r * .95)) ** 2 + (v / (r * .72)) ** 2)
            m = np.maximum(m, sm(1.1, .9, e) * (w > .02))
        return m

    # ------------------------------------------------------------------ weights
    def weights(s, P, skirt=None, part=None):
        """P rest positions -> (N, bones) weights, rows sum to 1"""
        n = len(P); W = np.zeros((n, len(s.bones)), F); j = s.j; bi = s.bi; z = P[:, 2]
        ps = s.p.get('scale', 1.0)
        # spine chain
        k = .045
        c = [('spine', j['spine'][2]), ('chest', j['chest'][2]), ('neck', j['neck'][2] + .01), ('head', j['head'][2] + .012)]
        prev = np.ones(n, F); names = ['hips'] + [q[0] for q in c]; acc = [prev]
        for nm, zz in c:
            kk = .040 if nm in ('spine', 'chest') else .026
            acc.append(sm(zz - kk, zz + kk, z))
        for i, nm in enumerate(names):
            hi = acc[i + 1] if i + 1 < len(acc) else 0
            W[:, bi[nm]] = np.maximum(acc[i] * (1 - hi), 0)
        dt = s.torso(P) 
        rest = np.ones(n, F)
        for S, sg in (('L', 1), ('R', -1)):
            Q = P * np.array([sg, 1, 1], F); A, B, C = j['upperarm.L'], j['forearm.L'], j['hand.L']
            a1, a2 = unit(B - A), unit(C - B)
            da = capsule(Q, A, B, s.b['arm_r'][0], s.b['arm_r'][2]); da = np.minimum(da, capsule(Q, B, C, s.b['arm_r'][2], s.b['arm_r'][4]))
            su = (Q - A) @ a1.astype(F); m = Q[:, 0] > 0
            wa = sm(-.030, .034, dt - da) * sm(-.040, .045, su) * m
            wa = np.maximum(wa, sm(.05, .10, su) * (da < dt) * m)
            if part == 'arm': wa = m * 1.0
            if part == 'leg': wa = wa * 0
            wf = sm(-.030, .030, (Q - B) @ unit(a1 + a2).astype(F)); wh = sm(-.016, .014, (Q - C) @ a2.astype(F))
            W *= (1 - wa)[:, None]
            W[:, bi[f'upperarm.{S}']] += wa * (1 - wf); W[:, bi[f'forearm.{S}']] += wa * wf * (1 - wh); W[:, bi[f'hand.{S}']] += wa * wf * wh
            wc = sm(.030, .095, Q[:, 0]) * sm(j['chest'][2] + .01, A[2] - .01, z) * .85 * (1 - sm(j['head'][2] - .05, j['head'][2], z))
            mv = W[:, bi['chest']] * wc; W[:, bi['chest']] -= mv; W[:, bi[f'clav.{S}']] += mv
            # legs
            hz, kz, az = j['thigh.L'][2], j['shin.L'][2], j['foot.L'][2]
            side = sm(-.018, .018, Q[:, 0])
            if skirt is not None:
                wl = skirt * side * (1 - wa)
                wk = np.zeros(n, F)
            else:
                wl = sm(hz + .035, hz - .060, z) * side * (1 - wa); wk = sm(kz + .034, kz - .034, z)
            wt = sm(az + .030, az - .006, z)
            mv = W[:, bi['hips']] * 0 + wl
            W[:, bi['hips']] = np.maximum(W[:, bi['hips']] - mv, 0) if skirt is None else W[:, bi['hips']]
            if skirt is not None: W[:, bi['hips']] *= 1 - wl; W[:, bi['spine']] *= 1 - wl
            W[:, bi[f'thigh.{S}']] += wl * (1 - wk); W[:, bi[f'shin.{S}']] += wl * wk * (1 - wt); W[:, bi[f'foot.{S}']] += wl * wk * wt
        return W / np.maximum(W.sum(1, keepdims=True), 1e-6)

    def hand_weights(s, X, S):
        """X in hand units"""
        n = len(X); W = np.zeros((n, len(s.bones)), F); bi = s.bi
        ds, ws = [], []
        for k in FING + ('thumb',):
            q = s.fj[k]; d = chain(X, q, [.07, .07, .065, .055])
            a = [unit(q[1] - q[0]), unit(q[2] - q[1]), unit(q[3] - q[2])]
            g1 = sm(-.07, .05, (X - q[0]) @ a[0].astype(F)) if k != 'thumb' else sm(-.06, .09, (X - q[0]) @ a[0].astype(F))
            g2 = sm(-.045, .045, (X - q[1]) @ unit(a[0] + a[1]).astype(F)); g3 = sm(-.035, .035, (X - q[2]) @ unit(a[1] + a[2]).astype(F))
            ds.append(d); ws.append((g1, g2, g3))
        D = np.stack(ds, 1); soft = np.exp(-(D - D.min(1, keepdims=True)) / .012); soft[:, 4] *= 1.0
        # palm belongs to the hand: fingers only count near their own chain
        soft /= soft.sum(1, keepdims=True); tot = np.zeros(n, F)
        for i, k in enumerate(FING + ('thumb',)):
            g1, g2, g3 = ws[i]; w = soft[:, i] * g1 * sm(.10, .03, D[:, i])
            W[:, bi[f'{k}1.{S}']] += w * (1 - g2); W[:, bi[f'{k}2.{S}']] += w * g2 * (1 - g3); W[:, bi[f'{k}3.{S}']] += w * g2 * g3; tot += w
        f = np.clip(1 - tot, 0, 1)
        wh = sm(-.20, .02, X[:, 1])
        W[:, bi[f'hand.{S}']] += f * wh; W[:, bi[f'forearm.{S}']] += f * (1 - wh)
        return W / W.sum(1, keepdims=True)
