"""rose_sepals - five sepals as a petal net that opens together with the bloom.

    nice -n 10 /home/user/of-work/venv/bin/python blender/rose_sepals.py [--test]      (also run by rose_green.py)

Reads  build/rose_bloom_1.npz (petals; any later version is picked up by running again) and writes
  build/rose_sepals.npz      net [S,5,16,10,3], variant, age, tone;  S and the q of the states = those of the petals
  build/rose_sepals_s5.npz   the same design at q = linspace(0,1,5)
  build/rose_sepal_rects.json   where the two variants lie in the leaf atlas
Method: a meridian curve for every sepal and state (hugging the real bud, then bent out, then reflexed with curled tips)
with an arched cross-section -> sheet -> contact: rays along the sheet normal push every sepal outside of all petals,
also between the states (Catmull-Rom path) -> B-spline net.  All in mm inside this file.
"""
import os, sys
for _k in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS'): os.environ.setdefault(_k, '1')
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import petalnet as pn
from rose_sepal_shape import ROSE_SEPAL, ROW
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
BUILD = '/home/user/of-work/build/'; NU, NV, NS = 10, 16, 5
sst = lambda x, a, b: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
rad = np.radians
VAR = [1, 0, 1, 0, 1]                              # "five brothers": bearded and beardless
LAYER = [.9, .0, 2.0, .3, 1.7]                    # quincuncial overlap: 0 inner .. 2 outer
PHI = 1.95+np.arange(5)*2*np.pi/5+np.array([.05, -.06, .03, .07, -.05])
END = rad([148, 128, 160, 138, 120])               # angle of the reflexed blade from the flower axis at q=1
CURL = rad([-78, 62, -45, -96, 74])                # last third: minus = flicks back outwards / up, plus = rolls in towards the stem
SIDE = rad([14, -18, -9, 20, -12])                 # sideways sweep of the tip
TWIST = rad([24, -30, 18, 34, -22]); LATE = [.0, .10, -.05, .06, .02]
R0, Z0 = 4.75, -2.35                               # where a sepal grows out of the flare of the hip (its lower edge is buried)

def catw(q, S):
    """Catmull-Rom weights of the S states at q, phantom end states 2b-c as in render_rose.state"""
    x = np.clip(q, 0, 1)*(S-1); i = min(int(x), S-2); t = x-i; w = np.zeros(S+2); c = [(-t+2*t*t-t**3)/2, (2-5*t*t+3*t**3)/2, (t+4*t*t-3*t**3)/2, (-t*t+t**3)/2]
    for j in range(4): w[i+j] += c[j]
    v = w[1:-1].copy(); v[0] += 2*w[0]; v[1] -= w[0]; v[-1] += 2*w[-1]; v[-2] -= w[-1]; return v

class Petals:
    """dense petal sheets of the bloom at any q, as an embree scene"""
    def __init__(s, path):
        z = np.load(path); s.net = z['net'].astype(float)*1e3; s.var = z['variant']; s.S = len(s.net); s.cache = {}
        g = {}
        for k in set(map(int, s.var)): G = pn.ROSE.patch_grid(k, 23, 31); g[k] = pn.ROSE.to_domain(G[..., 0].ravel(), G[..., 1].ravel())
        s.g = g; i = np.arange(23*31).reshape(31, 23); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); s.f = np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    def verts(s, q): n = np.tensordot(catw(q, s.S), s.net, 1); return np.concatenate([pn.eval_net(n[p], *s.g[int(k)]) for p, k in enumerate(s.var)])
    def cloud(s, q):
        """finer point cloud of the outer petals near the base of the bloom (finds petals that stand edge-on to a sepal)"""
        q = round(float(q), 5)
        if ('c', q) not in s.cache:
            if not hasattr(s, 'gf'): s.gf = {k: pn.ROSE.to_domain(*pn.ROSE.patch_grid(k, 49, 61).reshape(-1, 2).T) for k in s.g}
            n = np.tensordot(catw(q, s.S), s.net, 1); V = np.concatenate([pn.eval_net(n[p], *s.gf[int(k)]) for p, k in enumerate(s.var) if p > len(s.var)-26]); s.cache['c', q] = V[V[:, 2] < 16] if q > .3 else V
        return s.cache['c', q]
    def scene(s, q):
        q = round(float(q), 5)
        if q not in s.cache:
            from embreex import rtcore_scene as rtcs; from embreex.mesh_construction import TriangleMesh
            V = s.verts(q).astype(np.float32); F = np.concatenate([s.f+p*23*31 for p in range(len(s.var))]).astype(np.int32); sc = rtcs.EmbreeScene(); TriangleMesh(sc, V, F); s.cache[q] = (sc, V)
        return s.cache[q]
    def meridian(s, q, phi, c):
        """outer silhouette r(z) of the bud in a sector -> arc from the flare up along the bud, (n,2) r,z"""
        V = s.scene(q)[1]; r = np.hypot(V[:, 0], V[:, 1]); da = np.abs((np.arctan2(V[:, 1], V[:, 0])-phi+np.pi) % (2*np.pi)-np.pi); m = da < .55; zz = np.arange(-1, 46, .5); R = np.array([r[m & (np.abs(V[:, 2]-z0) < .6)].max(initial=0) for z0 in zz])
        ok = R > 0; R = np.interp(zz, zz[ok], R[ok]); top = zz[ok].max()-3.0; k = zz <= top; zz, R = zz[k], R[k]; R = np.maximum(R, gaussian_filter(R, 2.5, mode='nearest'))+c
        p = np.r_[[[R0, Z0], [6.35, -1.45], [7.35, -.80]], np.c_[R, zz][zz > .6]]; d = p[-1]-p[-6]; d /= np.hypot(*d); return np.r_[p, p[-1]+d*np.arange(1, 24)[:, None]*.8]

def sheet(P, i, q, na=25, nb=41):
    """target sheet (nb,na,3) of sepal i at q on an even domain grid; also a, b"""
    a, b = np.linspace(0, 1, na), np.linspace(0, 1, nb); A, B = np.meshgrid(a, b); X, Y = ROSE_SEPAL.from_domain(A, B); x, s = X*36, Y*36; L = 35.5; phi = PHI[i]; c = .32+.52*LAYER[i]; ss = np.linspace(0, 38, 400)
    t = np.clip(q+LATE[i]*np.sin(np.pi*np.clip(q, 0, 1)), 0, 1); hug = q < .32
    # tangent angle from the axis along the arc: from the bud silhouette or from the open pose
    if hug:
        m = P.meridian(q, phi, c); u = np.r_[0, np.cumsum(np.hypot(*np.diff(m, axis=0).T))]; mr, mz = np.interp(ss, u, m[:, 0]), np.interp(ss, u, m[:, 1]); mr, mz = gaussian_filter(mr, 9, mode='nearest'), gaussian_filter(mz, 9, mode='nearest'); mr += R0-mr[0]; mz += Z0-mz[0]
        loose = np.interp(q, [0, .25], [.10, 1.])*(1+.35*np.sin(i*2.4)); mr = mr+loose*(2.6*(ss/L)**2.2+3.2*sst(ss, 22, 36)**1.5*(i % 2*1.0+.35)); th = np.arctan2(np.gradient(mr), np.gradient(mz))
    else:
        th0 = rad(52); e = np.interp(t, [.35, .5, .62, .8, 1.], [rad(66), rad(84), rad(100), END[i]*.55+rad(100)*.45, END[i]]); wob = rad(6)*np.sin(ss*.22+i*1.7)*sst(q, .3, .8)
        cu = CURL[i]*np.interp(t, [.35, .5, .75, 1.], [.10, .30, .65, 1.])+rad(-14)*(1-sst(q, .4, .8)); th = th0+(e-th0)*(.45*sst(ss, 1.2, 4.2)+.55*sst(ss, 2., np.interp(q, [.4, 1], [9, 13.5])))+wob+cu*sst(ss, 17, 36)**1.25
    ds = ss[1]-ss[0]; r = R0+np.r_[0, np.cumsum(.5*(np.sin(th[1:])+np.sin(th[:-1])))*ds]; z = Z0+np.r_[0, np.cumsum(.5*(np.cos(th[1:])+np.cos(th[:-1])))*ds]
    I = lambda v: np.interp(s, ss, v); TH = I(th); er, ep = np.array([np.cos(phi), np.sin(phi), 0]), np.array([-np.sin(phi), np.cos(phi), 0]); ez = np.array([0, 0, 1.])
    sw = SIDE[i]*sst(q, .28, 1.)*(s/L)**2; swc = np.cumsum(np.interp(ss, [0, 36], [0, 1])**2*SIDE[i]*sst(q, .28, 1.))*ds                   # sideways drift of the midline
    C = I(r)[..., None]*er+I(z)[..., None]*ez+I(swc)[..., None]*ep; Tn = np.sin(TH)[..., None]*er+np.cos(TH)[..., None]*ez; N = -np.cos(TH)[..., None]*er+np.sin(TH)[..., None]*ez; N = np.where(hug, -np.cos(TH*.6)[..., None]*er+np.sin(TH*.6)[..., None]*ez, N)
    tw = TWIST[i]*sst(q, .3, 1.)*sst(s, 8, 36); E = -(ep*np.cos(sw)[..., None]-Tn*np.sin(sw)[..., None]*0); E2 = E*np.cos(tw)[..., None]+N*np.sin(tw)[..., None]; N2 = N*np.cos(tw)[..., None]-E*np.sin(tw)[..., None]
    kb = 1/np.maximum(I(r), np.interp(s, [0, 5], [4.9, 6.5])); ko = np.interp(s, [0, 2.5, 9, 20, 36], [1/4.9, 1/6.5, 1/13, 1/9 if CURL[i] < 0 else 1/16, 1/5.]); kap = kb*(1-sst(q, .2, .55))+ko*sst(q, .2, .55)*(1-.55*sst(q, .6, 1.)*(i % 2)); kap = np.maximum(kap, 1e-4)
    hw = ROSE_SEPAL.half(VAR[i], np.clip(Y, 0, .97), 1)*36; out = np.maximum(np.abs(x)-hw, 0)
    und = (.55*np.sin(s*.42+np.sign(x)*1.3+i)+.3*np.sin(s*.83+i*2.+np.sign(x)*.7))*(np.abs(x)/np.maximum(hw, 2))**2*sst(s, 5, 12)*np.interp(q, [0, .3, 1], [.12, .3, 1.]); und = np.clip(und, -2, 2)
    lift = -.42*out**1.15*np.interp(q, [0, .4, 1], [1., .8, .5])-.18*LAYER[i]*0
    S = C+E2*(np.sin(kap*x)/kap)[..., None]+N2*((1-np.cos(kap*x))/kap+und+lift)[..., None]; return S, a, b

def normals(net, a, b): return pn.eval_net(net, a, b, True)

def solve(P, S, rounds=40, sub=3, clear=.40, verbose=True):
    """targets for S states, then contact with the petals on the whole path"""
    qs = np.linspace(0, 1, S); T = np.stack([[sheet(P, i, q)[0] for i in range(NS)] for q in qs]); _, a, b = sheet(P, 0, 0.)
    fit = lambda X: pn.fit_net(X, a, b, NU, NV, 3e-6); net = np.array([[fit(T[s, i]) for i in range(NS)] for s in range(S)])
    # contact points: the green body with lobes, on the flat outline grid
    pts, flatY = [], []
    for i in range(NS):
        G = ROSE_SEPAL.patch_grid(VAR[i], 11, 35)[1:].reshape(-1, 2); O = ROSE_SEPAL.outline(VAR[i], 260); O = O[O[:, 1] > .03]; pts.append(ROSE_SEPAL.to_domain(*np.r_[G, O].T)); flatY.append(np.r_[G, O][:, 1])
    fine = np.linspace(0, 1, (S-1)*sub+1)
    # response of the net to a push at the contact points: regularised least squares in control-point space
    NU2 = NU*NV; Dm = []
    for ax, n, m in ((0, NV, NU), (1, NU, NV)): D = np.diff(np.eye(n), 2, axis=0); Dm.append(np.kron(D, np.eye(m)) if ax == 0 else np.kron(np.eye(m), D))
    reg = sum(d.T@d for d in Dm); fixed = np.zeros(NU2); fixed[:NU] = 1; M = [np.einsum('nv,nu->nvu', pn.basis(q[1], NV), pn.basis(q[0], NU)).reshape(len(q[0]), -1) for q in pts]
    for it in range(rounds):
        worst = 0; dn = np.zeros_like(net); wt = np.zeros((S, NS))
        for q in fine:
            w = catw(q, S); n = np.tensordot(w, net, 1); sc, _ = P.scene(q)
            XN = [normals(n[i], *pts[i]) for i in range(NS)]
            for i in range(NS):
                X, nn = XN[i]; need = clear+.50*LAYER[i]*(1-sst(q, .3, .5))+.24*(1-sst(flatY[i], .10, .26));                       # claws are thicker
                push = np.zeros(len(X)); o = X.astype(np.float32)
                far = 9.0; h = sc.run((X+nn*.001).astype(np.float32), (-nn).astype(np.float32), query='INTERSECT', output=1); d = h['tfar']; hit = (h['primID'] >= 0) & (d < far); push[hit] = d[hit]+need[hit]            # a petal on the outer side: wrong side
                h = sc.run((X-nn*.001).astype(np.float32), nn.astype(np.float32), query='INTERSECT', output=1); d = h['tfar']; hit2 = (h['primID'] >= 0) & (d < need) & ~hit; push[hit2] = (need-d)[hit2]
                V = P.cloud(q); d, j = cKDTree(X).query(V, distance_upper_bound=2.2); ok = np.isfinite(d); j = j[ok]; dv = V[ok]-X[j]; sg = (dv*nn[j]).sum(1); lt = np.sqrt(np.maximum((dv*dv).sum(1)-sg*sg, 0)); nj = need[j]*.85; m = (lt < .9) & (sg < nj); np.maximum.at(push, j[m], np.minimum(nj[m]-sg[m], 2.))
                if q < .55:                                                          # the outer one of two neighbours stays outside
                    for k in ((i+1) % NS, (i-1) % NS):
                        if LAYER[k] < LAYER[i]: Xk, nk = XN[k]; d, j = cKDTree(Xk).query(X, distance_upper_bound=1.6); m = np.isfinite(d); dv = X[m]-Xk[j[m]]; sg = (dv*nk[j[m]]).sum(1); lt = np.sqrt(np.maximum((dv*dv).sum(1)-sg*sg, 0)); a_ = np.where(m)[0]; g = (lt < .9) & (sg > -.42) & (flatY[i][a_] > .12); push[a_[g]] = np.maximum(push[a_[g]], np.minimum(sg[g]+.42, 1.))
                if q < .34: rr = np.hypot(X[:, 0], X[:, 1]); push = np.where((X[:, 2] < .4), np.minimum(push, .5), push)
                worst = max(worst, push.max())
                if push.max() > .02:
                    A = M[i]; on = push > 0; W = np.where(on, 1., .12); dX = -nn*push[:, None]*.8; H = (A*W[:, None]).T@A+reg*(.35 if it < 14 else .05)+np.diag(fixed*1e3)+np.eye(NU2)*1e-4; dc = np.linalg.solve(H, (A*W[:, None]).T@dX).reshape(NV, NU, 3)
                    for s in range(S):
                        if abs(w[s]) > .05: dn[s, i] += dc*abs(w[s]); wt[s, i] += abs(w[s])*1.0
        net += dn/np.maximum(wt, .6)[:, :, None, None, None]
        if worst < .05: break
    if verbose: print(f'   contact: {it+1} rounds, last push {worst:.2f} mm', flush=True)
    return net

def tones(): r = np.random.default_rng(8); return (1+r.normal(0, .05, (NS, 1))+r.normal(0, .025, (NS, 3))).astype(np.float32)

def bloom_path(): return BUILD+'rose_bloom_1.npz'
def write_rects():
    import json; from rose_leaf_tex import sepal_rect
    json.dump(dict(note='uv rectangle [x, y, w, h] in the 2048 leaf atlas, v UP (Blender / OpenGL, origin bottom left): u = x+(X+.5)*w, v = y+Y*h for flat tile coords X, Y. For glTF / three.js flipY=false use y_vdown: v = y_vdown-Y*h',
                   variants={str(k): dict(rect_v_up=[round(float(v), 7) for v in sepal_rect(k)], y_vdown=round(1-float(sepal_rect(k)[1]), 7)) for k in (0, 1)}), open(BUILD+'rose_sepal_rects.json', 'w'), indent=1)

def write():
    write_rects()
    P = Petals(bloom_path()); out = {}
    for S, name in ((P.S, 'rose_sepals.npz'), (5, 'rose_sepals_s5.npz')):
        for clear in (.40, .47, .55, .65):                                       # more air if the triangle test still finds a touch
            net = solve(P, S, clear=clear); np.savez(BUILD+name, net=(net*1e-3).astype(np.float32), variant=np.array(VAR), age=np.array([.9, .8, 1., .85, .95], np.float32), tone=tones()); print(name, net.shape, 'max |xyz| mm', np.abs(net).max((0, 1, 2, 3)).round(1), flush=True)
            if sum(sum(x[1:6]) for x in test(name, 41, quiet=clear < .6)) == 0: break
    return P

def shells(net_q, k_of, half=1., hairs=46):
    """complete sepal meshes (metres) at one q -> list of dicts v, t, uv (atlas), n, side"""
    from rose_leaf_tex import sepal_rect, uv_strip
    out = []
    for i in range(NS):
        k = int(k_of[i]); m = ROSE_SEPAL.patch_mesh(k, hairs=hairs); X, n = pn.eval_net(net_q[i].astype(float), *m['ab'].T, True); sd = m['side']; x, y, w, h = sepal_rect(k); uv = np.c_[x+(m['flat'][:, 0]+.5)*w, y+m['flat'][:, 1]*h]
        if (sd == 3).any(): j = np.where(sd == 3)[0]; uv[j] = uv_strip('HAIR', np.tile([.05, .05, .5, .5, .9, .9, .95], len(j)//7), np.full(len(j), .5))
        out.append(dict(v=X+n*m['h'][:, None]*half, t=m['tri'], uv=uv, n=np.where((sd == 1)[:, None], -n, n), side=np.where(sd == 1, -1., 1.), sd=sd, flat=m['flat']))
    return out

def to_blender(coll, mats, q=1.):
    import rose_green as G
    f = BUILD+'rose_sepals.npz'
    if not os.path.exists(f): return []
    z = np.load(f); n = np.tensordot(catw(q, len(z['net'])), z['net'].astype(float), 1); obs = []
    for i, d in enumerate(shells(n, z['variant'])):
        t = d['t']; back = (d['sd'][t] == 1).all(1); d['m'] = back.astype(int); d['tint'] = np.tile(z['tone'][i], (len(d['v']), 1))
        d['n'] = np.where((d['sd'] >= 2)[:, None], G.mesh_normals(d['v'], t), d['n']); obs.append(G.to_object(f'sepal_{i}', d, coll, mats))
    return obs

def test(name='rose_sepals.npz', nq=21, quiet=False):
    """triangle-triangle test of the closed shells (thickness included) against petal shells, hip, stem and each other"""
    import bpy; from mathutils.bvhtree import BVHTree; import patches, rose_green as G
    z = np.load(BUILD+name); b = np.load(bloom_path()); S = len(z['net']); SB = len(b['net']); shp = {k: patches.shell(pn.ROSE, k, 21, 27) for k in set(map(int, b['variant']))}
    parts, _, _ = G.build_all(); st = [BVHTree.FromPolygons((parts[k]['v']*1e3).tolist(), parts[k]['t'].tolist()) for k in ('hip', 'stem')]; tot = 0; rep = []; bad = 0
    for q in np.linspace(0, 1, nq):
        nb = np.tensordot(catw(q, SB), b['net'].astype(float), 1); V, F, o = [], [], 0
        for p, k in enumerate(b['variant']): s = shp[int(k)]; X, n = pn.eval_net(nb[p], s['dom'][:, 0], s['dom'][:, 1], True); V.append(X+n*s['h'][:, None]*.17e-3); F.append(s['index']+o); o += len(X)
        V, F = np.concatenate(V)*1e3, np.concatenate(F); bt = BVHTree.FromPolygons(V.tolist(), F.tolist()); sh = shells(np.tensordot(catw(q, S), z['net'].astype(float), 1), z['variant']); tr = []; row = [round(float(q), 2)]; hp = 0; crossY = []
        for d in sh:
            keep = (d['sd'][d['t']] < 3).all(1); T = d['t'][keep]; X = d['v']*1e3; B = BVHTree.FromPolygons(X.tolist(), T.tolist()); tr.append(B); ov = B.overlap(bt); row.append(len(set(x for x, _ in ov))); fy = d['flat'][T][:, :, 1].min(1); crossY += [fy[x] for x, _ in ov]; hp += sum(len(set(x for x, _ in B.overlap(s) if fy[x] > .10)) for s in st)
        Yf = [d['flat'][d['t'][(d['sd'][d['t']] < 3).all(1)]][:, :, 1].min(1) for d in sh]; ss = [sum(1 for x, y in tr[i].overlap(tr[j]) if min(Yf[i][x], Yf[j][y]) > .16) for i in range(5) for j in range(i)]; row += [sum(ss), hp, crossY and round(float(max(crossY)), 2)]; rep.append(row); tot += sum(row[1:6])
    if quiet: print(f'   {name}: petal crossings {tot}, sepal-sepal {sum(r[6] for r in rep)}, hip/stem {sum(r[7] for r in rep)} over {nq} states', flush=True); return rep
    print('q | crossing triangles with petals for sepal 0..4 | sepal-sepal pairs above Y=.16 | hip+stem (above Y=.10) | highest Y of a petal crossing'); [print('  ', r) for r in rep]; print('total petal crossings', tot, 'of', nq, 'states'); return rep

if __name__ == '__main__':
    if '--test' not in sys.argv: write()
    else: test()
