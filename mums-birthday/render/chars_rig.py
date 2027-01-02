"""Skeleton maths: forward kinematics, arm / leg reaching, finger poses and the named body poses. Character space:
origin between the feet, x = character's left, -y = front, z up, metres."""
import numpy as np
from chars_body import Body, unit, FING
M = np.diag([-1., 1., 1.])


def axis_rot(ax, deg):
    a = np.radians(deg); x, y, z = unit(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def euler(r):
    return axis_rot((0, 0, 1), r[2]) @ axis_rot((0, 1, 0), r[1]) @ axis_rot((1, 0, 0), r[0])


# finger bends in degrees: three joints each; thumb = (towards the palm, across the palm, tip bend)
HANDS = dict(
    relax=dict(index=(10, 16, 10), middle=(15, 20, 12), ring=(19, 24, 14), pinky=(23, 26, 14), thumb=(18, 4, 8)),
    flat=dict(index=(-3, -6, -6), middle=(-3, -6, -6), ring=(-3, -6, -6), pinky=(-3, -6, -6), thumb=(-6, -4, 0)),
    clap=dict(index=(0, 0, -4), middle=(0, 0, -4), ring=(0, 0, -4), pinky=(2, 2, -2), thumb=(-10, 6, 0)),
    hold=dict(index=(56, 72, 40), middle=(60, 74, 42), ring=(62, 76, 42), pinky=(62, 76, 42), thumb=(46, 30, 34)),
    pinch=dict(index=(46, 42, 22), middle=(34, 40, 22), ring=(40, 44, 24), pinky=(44, 46, 24), thumb=(44, 20, 16)),
    support=dict(index=(18, 22, 14), middle=(20, 24, 14), ring=(22, 26, 14), pinky=(24, 28, 14), thumb=(6, -6, 4)),
    point=dict(index=(-2, -4, -4), middle=(64, 78, 42), ring=(66, 80, 44), pinky=(66, 80, 44), thumb=(40, 34, 34)),
)


class Rig:
    def __init__(s, body):
        s.b = body; s.j = {k: np.asarray(v, float) for k, v in body.j.items()}; s.bones = body.bones; s.par = body.par
        s.hf = {'L': body.hf.astype(float)}; s.hf['R'] = M @ s.hf['L']
        s.palm = {'L': body.palm_c - body.j['hand.L']}; s.palm['R'] = M @ s.palm['L']
        s.D = {b: np.eye(4) for b in s.bones}

    # ---- kinematics
    def _place(s, b, R, move=None):
        """bone b gets the rest->posed map: rotate by the local R round its joint, then follow the parent"""
        p = s.par.get(b); P = s.D[p] if p else np.eye(4); L = np.eye(4); L[:3, :3] = R; j = s.j[b]
        L[:3, 3] = j - R @ j + (0 if move is None else np.asarray(move)); s.D[b] = P @ L

    def _world(s, b, R, pos):
        """bone b gets the global rotation R with its joint at pos"""
        D = np.eye(4); D[:3, :3] = R; D[:3, 3] = pos - R @ s.j[b]; s.D[b] = D

    def at(s, b, q=None): return (s.D[b] @ np.append(s.j[b] if q is None else q, 1))[:3]

    def _two(s, up, lo, end, target, pole):
        A, B, C = s.j[up], s.j[lo], s.j[end]; A1 = s.at_parent(up); a, b = np.linalg.norm(B - A), np.linalg.norm(C - B)
        v = target - A1; d = np.linalg.norm(v); d2 = np.clip(d, abs(a - b) + .01, (a + b) * .9985); u = v / max(d, 1e-9); T = A1 + u * d2
        pole = np.asarray(pole, float); e = pole - u * (pole @ u); e = unit(e) if np.linalg.norm(e) > 1e-5 else unit(np.cross(u, [1, 0, .1]))
        ca = np.clip((a * a + d2 * d2 - b * b) / (2 * a * d2), -1, 1); B1 = A1 + u * a * ca + e * a * np.sqrt(1 - ca * ca)
        def fr(p, q, r):
            x = unit(q - p); n = unit(np.cross(q - p, r - q)); return np.stack([x, n, np.cross(x, n)], 1), n
        F0, n0 = fr(A, B, C); F1, n1 = fr(A1, B1, T)
        x0, x1 = unit(C - B), unit(T - B1)
        G0 = np.stack([x0, n0, np.cross(x0, n0)], 1); G1 = np.stack([x1, n1, np.cross(x1, n1)], 1)
        s._world(up, F1 @ F0.T, A1); s._world(lo, G1 @ G0.T, B1); return T

    def at_parent(s, b):
        return (s.D[s.par[b]] @ np.append(s.j[b], 1))[:3]

    def hand_rot(s, S, palm, fingers):
        f = unit(fingers); n = np.asarray(palm, float); n = unit(n - f * (n @ f)); det = np.sign(np.linalg.det(s.hf[S])); t = np.cross(f, n) * det
        return np.stack([t, f, n], 1) @ np.linalg.inv(s.hf[S])

    def arm_to(s, S, at, pole=None, palm=None, fingers=None, wrist=False, swing=0., lift=None):
        """palm centre (or the wrist) to a point in character space"""
        up, lo, h, cl = f'upperarm.{S}', f'forearm.{S}', f'hand.{S}', f'clav.{S}'; sg = 1 if S == 'L' else -1; at = np.asarray(at, float)
        # the shoulder helps when the arm goes up or forward
        s._place(cl, np.eye(3)); sh = s.at_parent(up); C = s.D['chest'][:3, :3]; v = C.T @ unit(at - sh)
        r = np.linalg.norm(at - sh) / (np.linalg.norm(s.j[lo] - s.j[up]) + np.linalg.norm(s.j[h] - s.j[lo]) + .05)
        el = (26 * np.clip(v[2], 0, 1) ** 1.2 + 4 * v[2]) * np.clip(r, .6, 1) if lift is None else lift
        fw = 12 * np.clip(-v[1], -.3, 1) * np.clip(r, .5, 1)
        s._place(cl, euler((0, -sg * el, -sg * fw)))
        if pole is None: pole = C @ np.array([sg * .55, .35, -1.0])
        if palm is not None:
            R = s.hand_rot(S, palm, fingers if fingers is not None else unit(at - sh)); w = at - (R @ s.palm[S] if not wrist else 0)
            T = s._two(up, lo, h, w, pole)
        else:
            w = at.copy()
            for _ in range(8):
                T = s._two(up, lo, h, w, pole); R = s.D[lo][:3, :3]
                if wrist: break
                w = w + .9 * (at - (T + R @ s.palm[S]))
        # half of the turn of the hand already happens along the forearm
        Rf = s.D[lo][:3, :3]; ax = unit(Rf @ (s.j[h] - s.j[lo])); rel = R @ Rf.T; t0 = unit(Rf @ s.hf[S][:, 0]); t1 = rel @ t0; t1 = t1 - ax * (t1 @ ax)
        if np.linalg.norm(t1) > .2:
            t0 = unit(t0 - ax * (t0 @ ax)); t1 = unit(t1); tw = np.degrees(np.arctan2(np.cross(t0, t1) @ ax, t0 @ t1)); s._world(lo, axis_rot(ax, tw * .55) @ Rf, s.at(lo))
        s._world(h, R, T); s._fingers(S); return T

    def _fingers(s, S, pose=None):
        if pose is not None: s.hp[S] = pose
        q = s.hp.get(S, 'relax'); amt = 1.0
        if isinstance(q, (tuple, list)): q, amt = q
        a, r = (HANDS[q], HANDS['flat']) if isinstance(q, str) else (q, HANDS['flat'])
        t, f, n = s.hf['L'].T; par = s.D[f'hand.{S}']
        for k in FING + ('thumb',):
            c = [r[k][i] + (a[k][i] - r[k][i]) * amt for i in range(3)]
            for i in range(3):
                if k != 'thumb': R = axis_rot(np.cross(f, n), c[i])
                elif i == 0: R = axis_rot(np.cross(t, n), c[0]) @ axis_rot(np.cross(f, -t), c[1] * .5)
                else: R = axis_rot(np.cross(unit(f + .5 * t), unit(-t + .35 * n)), c[1] if i == 1 else c[2])
                s._place(f'{k}{i + 1}.{S}', R if S == 'L' else M @ R @ M)

    # ---- a whole pose
    def apply(s, spec):
        """spec: rot {bone: degrees}, move (hips), feet {L/R: (x, y, z, turn)}, arms {L/R: dict for arm_to}, hands {L/R: name}"""
        rt = dict(spec.get('rot', {})); s.hp = dict(spec.get('hands', {}))
        for k in list(rt):
            if k in ('clav', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot'):
                v = rt.pop(k); rt.setdefault(k + '.L', v); rt.setdefault(k + '.R', (v[0], -v[1], -v[2]))
        g = lambda b: euler(rt.get(b, (0, 0, 0)))
        s._place('root', g('root')); s._place('hips', g('hips'), spec.get('move', (0, 0, 0)))
        for b in ('spine', 'chest', 'neck', 'head'): s._place(b, g(b))
        for S in 'LR':
            sg = 1 if S == 'L' else -1
            ft = spec.get('feet', {}).get(S, 'rest') if spec.get('feet') != 'free' else None
            if ft is None:
                for b in ('thigh', 'shin', 'foot'): s._place(f'{b}.{S}', g(f'{b}.{S}'))
            else:
                j = s.j[f'foot.{S}']; x, y, z, tn = (0, 0, 0, 0) if ft == 'rest' else (tuple(ft) + (0, 0, 0, 0))[:4]
                T = s._two(f'thigh.{S}', f'shin.{S}', f'foot.{S}', j + [x, y, z], spec.get('knee', (sg * .12, -1, 0)))
                s._world(f'foot.{S}', euler((rt.get(f'foot.{S}', (0, 0, 0))[0], 0, tn)), T)
            a = spec.get('arms', {}).get(S)
            if a: s.arm_to(S, **a)
            else:
                for b in ('clav', 'upperarm', 'forearm', 'hand'): s._place(f'{b}.{S}', g(f'{b}.{S}'))
                s._fingers(S)


# ------------------------------------------------------------------ named poses
def _dims(r):
    j = r.j; d = dict(sh=j['upperarm.L'], reach=np.linalg.norm(j['forearm.L'] - j['upperarm.L']) + np.linalg.norm(j['hand.L'] - j['forearm.L']), hip=j['hips'][2], head=j['head'][2], hand=r.b.H)
    d['front'] = -r.b.b.get('front', .10); return d


def stand(r, sway=0., **k):
    """weight a little on one leg, arms hanging softly. sway -1..1"""
    d = _dims(r); sh = d['sh']; L = d['reach']; a = {}
    for S, sg in (('L', 1), ('R', -1)):
        w = np.array([sg * (sh[0] + .36 * L), -.05 - .02 * sg, sh[2] - .90 * L]); a[S] = dict(at=w, wrist=True, pole=(sg * .5, 1, -.1), palm=(-sg * .8, .25, .1), fingers=(sg * .12, -.14, -1))
    return dict(rot={'hips': (0, 1.5 + 2 * sway, 2), 'spine': (-1, -2 - 2 * sway, 0), 'chest': (0, -1 - sway, -2), 'head': (2, 2 + 2 * sway, 2)}, move=(.008 + .012 * sway, 0, -.003), arms=a, hands={'L': 'relax', 'R': 'relax'})


def clap(r, phase=0., height=0., **k):
    """phase 0 = palms together, .5 = widest"""
    d = _dims(r); o = .5 - .5 * np.cos(2 * np.pi * phase); g = .007 + .085 * o; y = d['front'] - .40 * d['reach']; z = d['sh'][2] - .02 + height
    a = {S: dict(at=(sg * g, y, z + .012 * sg), pole=(sg * 1.0, .1, -.75), palm=(-sg, -.12 * 0 - .25 * o, .05), fingers=(-sg * (.10 - .25 * o), -.62, .78)) for S, sg in (('L', 1), ('R', -1))}
    return dict(rot={'spine': (1.5 - 2 * o, 0, 0), 'chest': (-1 + 2 * o, 0, 0), 'head': (2 - 2 * o, 4, 0)}, move=(0, 0, -.003 - .004 * o), arms=a, hands={'L': 'clap', 'R': 'clap'})


def hang_garland(r, swing=0., spread=.16, **k):
    """both arms up, looking at the hands; for standing on a stool"""
    d = _dims(r); L = d['reach']; sh = d['sh']
    a = {S: dict(at=(sg * (sh[0] * .55 + spread * .5) + .01 * swing, -.34 * L, sh[2] + 1.16 * L + .02 * sg), pole=(sg * 1, .2, -.5), palm=(-sg * .5, -.9, .1), fingers=(-sg * .25, -.2, 1)) for S, sg in (('L', 1), ('R', -1))}
    return dict(rot={'spine': (-3, 0, 0), 'chest': (-5, 1 + swing, 0), 'neck': (-7, 0, 0), 'head': (-14, 2 * swing, 0)}, move=(0, 0, 0), arms=a, hands={'L': 'pinch', 'R': 'pinch'}, feet={'L': (-.012, -.02, 0, 4), 'R': (.012, .02, 0, -8)})


def hold_tray(r, width=.30, height=None, depth=None, tilt=0., **k):
    """both hands under the two sides of a tray or pie dish of the given width; its middle is at tray_center()"""
    d = _dims(r); z = height if height is not None else d['sh'][2] - .62 * d['reach']; y = depth if depth is not None else d['front'] - .46 * d['reach']
    a = {S: dict(at=(sg * width * .5, y, z), pole=(sg * .8, .7, -.6), palm=(-sg * .55, 0, .85), fingers=(-sg * .16, -1, .10)) for S, sg in (('L', 1), ('R', -1))}
    return dict(rot={'spine': (-1, 0, 0), 'chest': (-2, 0, 0), 'head': (4, 3, 0)}, arms=a, hands={'L': 'support', 'R': 'support'}, tray=(0, y, z))


def sit_craft(r, seat=.42, table=.70, lean=10., hands_at=None, **k):
    """seated: hips on a seat of the given height, hands on the table top"""
    d = _dims(r); hip = r.j['thigh.L'][2]; rad = r.b.b['leg_r'][0]; dz = seat + rad * .95 - hip; L = d['reach']
    y = -.10 - .50 * L; h = hands_at or {'L': (.095, y, table + .025), 'R': (-.085, y - .01, table + .03)}
    a = {S: dict(at=h[S], pole=(sg * 1, .5, -.55), palm=(-sg * .25, .05, -1), fingers=(-sg * .45, -1, -.12)) for S, sg in (('L', 1), ('R', -1))}
    th = np.linalg.norm(r.j['shin.L'] - r.j['thigh.L']); fz = max(0., seat - (r.j['shin.L'][2] - .02)) * .9
    ft = {S: (sg * .02, -th * .98 + .012, max(0, dz + fz * 0 + max(0, hip + dz - rad - r.j['shin.L'][2])), sg * 4) for S, sg in (('L', 1), ('R', -1))}
    return dict(rot={'hips': (4, 0, 0), 'spine': (lean * .5, 0, 0), 'chest': (lean * .5, 0, 0), 'neck': (5, 0, 0), 'head': (9, 0, 0)}, move=(0, .0, dz), arms=a, hands={'L': 'relax', 'R': 'pinch'}, feet=ft)


def hold_bouquet(r, sway=0., **k):
    """a bunch of flowers held in front of the chest, one hand at the stems, one below it"""
    d = _dims(r); y = d['front'] - .30 * d['reach']; z = d['sh'][2] - .46 * d['reach']
    a = {'R': dict(at=(.0, y, z), pole=(-1, .3, -.6), palm=(.45, .75, .05), fingers=(.9, -.5, .12)), 'L': dict(at=(.025, y + .004, z - .78 * d['hand']), pole=(1, .3, -.6), palm=(-.45, .75, .05), fingers=(-.9, -.5, .12))}
    return dict(rot={'spine': (-1, 0, 0), 'chest': (-1, 1 + sway, 0), 'head': (7, 6 + 2 * sway, 6)}, arms=a, hands={'L': ('hold', .80), 'R': ('hold', .80)}, move=(.004 * sway, 0, 0))


def sing(r, phase=0., style='heart', **k):
    """style 'heart': one hand on the heart, the other a little open; 'open': both arms open. phase 0..1 sways"""
    d = _dims(r); sw = np.sin(2 * np.pi * phase); L = d['reach']; sh = d['sh']
    op = lambda S, sg: dict(at=(sg * (sh[0] + .44 * L), d['front'] - .30 * L, sh[2] - .48 * L + .012 * sw), pole=(sg * .6, .8, -.8), palm=(-sg * .25, -.45, .85), fingers=(sg * .55, -.9, .28))
    a = {'L': op('L', 1), 'R': op('R', -1)}; h = {'L': 'support', 'R': 'support'}
    if style == 'heart': a['R'] = dict(at=(.022, d['front'] - .012, sh[2] - .055), pole=(-1, -.1, -.65), palm=(.10, 1, 0), fingers=(1, .12, .30)); h['R'] = 'clap'
    return dict(rot={'hips': (0, 1.5 * sw, 0), 'spine': (-1, 2 * sw, 0), 'chest': (-3, 1.5 * sw, 0), 'head': (-4, 3 * sw + 2, 0)}, move=(.010 * sw, 0, -.002), arms=a, hands=h)


def lean_blow(r, lean=26., hands_at=None, **k):
    """bending towards the candles, hands on the table edge or the knees"""
    d = _dims(r); L = d['reach']; a = {}
    h = hands_at or {'L': (.15, d['front'] - .34 * L, max(.72, d['sh'][2] - .92 * L)), 'R': (-.15, d['front'] - .34 * L, max(.72, d['sh'][2] - .92 * L))}
    for S, sg in (('L', 1), ('R', -1)): a[S] = dict(at=h[S], pole=(sg * 1, .7, .0), palm=(-sg * .1, .05, -1), fingers=(-sg * .2, -1, -.05))
    return dict(rot={'hips': (lean * .45, 0, 0), 'spine': (lean * .35, 0, 0), 'chest': (lean * .30, 0, 0), 'neck': (-lean * .15, 0, 0), 'head': (-lean * .35, 0, 0)}, move=(0, .05 * lean / 26, -.012), arms=a, hands={'L': 'flat', 'R': 'flat'})


def watch_window(r, arm='point', side='R', phase=0., neighbour=None, **k):
    """seen from behind, face lifted to the sky. arm: 'point' (one hand points up), 'hug' (one arm round a neighbour,
    give neighbour=(x, y, z) of the far shoulder in character space), 'down'"""
    q = stand(r); d = _dims(r); L = d['reach']; sh = d['sh']; sg = 1 if side == 'L' else -1
    q['rot'].update({'chest': (-4, 0, 0), 'neck': (-6, 0, 0), 'head': (-12, 3 * np.sin(6.28 * phase), 0)})
    if arm == 'point': q['arms'][side] = dict(at=(sg * (sh[0] + .22 * L), -.72 * L, sh[2] + .52 * L), pole=(sg, .2, -.8), palm=(-sg * .35, -.1, -1), fingers=(sg * .18, -.85, .62)); q['hands'][side] = 'point'
    if arm == 'hug':
        at = neighbour if neighbour is not None else (sg * (sh[0] + .62 * L), .09, sh[2] - .18 * L); q['arms'][side] = dict(at=at, pole=(sg * .3, 1, -.6), palm=(-sg * .2, -.9, -.35), fingers=(sg * .9, -.35, -.25)); q['hands'][side] = 'support'
    return q


def rest(r, **k):
    return dict(hands={'L': 'flat', 'R': 'flat'})


POSES = dict(rest=rest, stand=stand, clap=clap, hang_garland=hang_garland, hold_tray=hold_tray, sit_craft=sit_craft, hold_bouquet=hold_bouquet, sing=sing, lean_blow=lean_blow, watch_window=watch_window)
