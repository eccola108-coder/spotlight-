"""transfer - soft light inside a bloom (precomputed radiance transfer).

For every petal, on a small grid that shares the patch parameterisation (c,r) of petalnet.patch_grid,
and for both sides, computes how much light of each spherical-harmonics lobe (L2, 9 values) reaches it:
  dir  - straight from the surroundings, blocked by the other petals
  ind  - bounced between petals and shone through them (RGB, 8 bounces), which makes a rose glow inside.
At runtime: irradiance/pi = sum_i dir_i*Lamb_i + ind_i*(Lamb_i+Lsun_i). 36 numbers per point are packed by PCA.

usage: transfer.py out_prefix bloom.npz [sepals.npz]
"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import petalnet as pn
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh

LU, LV, RAYS, BOUNCES = 9, 11, 384, 9
KPCA = 12

def sh9(d):
    x, y, z = d[..., 0], d[..., 1], d[..., 2]
    return np.stack([.282095*np.ones_like(x), .488603*y, .488603*z, .488603*x, 1.092548*x*y, 1.092548*y*z,
                     .315392*(3*z*z-1), 1.092548*x*z, .546274*(x*x-y*y)], -1)

def albedo_rose(Y, tone, side):
    """mean petal reflectance / transmittance along the flat height, linear RGB"""
    from numpy import interp as I
    y = [0, .12, .28, .55, .85, 1]
    r = np.stack([I(Y, y, [.62, .74, .80, .80, .78, .74]), I(Y, y, [.60, .66, .60, .54, .50, .44]), I(Y, y, [.26, .42, .50, .50, .47, .43])], -1)
    t = np.stack([I(Y, y, [.16, .24, .33, .38, .42, .45]), I(Y, y, [.15, .18, .17, .17, .18, .18]), I(Y, y, [.04, .09, .14, .15, .16, .16])], -1)
    s = r+t; k = np.minimum(1, .96/s.max(-1, keepdims=True))
    return r*k*tone, t*k*tone

def albedo_leaf(Y, tone, side):
    o = np.ones_like(Y)[:, None]
    return o*[.10, .20, .07]*tone, o*[.05, .13, .02]*tone

def patch_grid(shape, k, nu, nv):
    G = shape.patch_grid(k, nu, nv); return (G, *shape.to_domain(G[..., 0], G[..., 1]))

def bake(parts, seed=1):
    """parts: list of (npz dict, FlatShape, albedo function). All parts shade and light each other."""
    E = [(z['net'][:, p], sh, int(z['variant'][p]), z['tone'][p] if 'tone' in z else np.ones(3), al) for z, sh, al in parts for p in range(z['net'].shape[1])]
    S, P = parts[0][0]['net'].shape[0], len(E)
    MU, MV = 25, 31                                    # occluder mesh
    cache = {}
    def grid(e, nu, nv):
        k = (id(e[1]), e[2], nu, nv)
        if k not in cache: cache[k] = patch_grid(e[1], e[2], nu, nv)
        return cache[k]
    f = np.arange((MV-1)*MU).reshape(MV-1, MU)[:, :-1].ravel()
    F = np.r_[np.c_[f, f+1, f+MU+1], np.c_[f, f+MU+1, f+MU]]; nq = len(f)
    rng = np.random.default_rng(seed)
    i = np.arange(RAYS)+.5; r = np.sqrt(i/RAYS); th = i*2.399963229728653
    L = np.c_[r*np.cos(th), r*np.sin(th), np.sqrt(1-r*r)]
    out = np.zeros((S, P, 2, LV, LU, 36), np.float32); vis = np.zeros((S, P, 2, LV, LU), np.float32)
    for s in range(S):
        V = np.concatenate([pn.eval_net(e[0][s], *grid(e, MU, MV)[1:]) for e in E]).astype(np.float32)
        T = np.concatenate([F+p*MU*MV for p in range(P)]).astype(np.int32); owner = np.repeat(np.arange(P), len(F))
        nT = np.cross(V[T[:, 1]]-V[T[:, 0]], V[T[:, 2]]-V[T[:, 0]])
        scene = rtcs.EmbreeScene(); TriangleMesh(scene, V, T)
        X, N, rho, tau = [], [], [], []
        for e in E:
            G, a, b = grid(e, LU, LV); q, n = pn.eval_net(e[0][s], a, b, True); X.append(q); N.append(n)
            R, t = e[4](G[..., 1].ravel(), e[3], 0); rho.append(R); tau.append(t)
        X, N, rho, tau = map(np.concatenate, (X, N, rho, tau)); M = len(X)
        Td = np.zeros((2, M, 9)); rows, cols, wts = [], [], []
        for side, sg in ((0, 1.), (1, -1.)):
            n = N*sg; t1 = np.cross(n, np.where(np.abs(n[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]])); t1 /= np.linalg.norm(t1, axis=1)[:, None]; t2 = np.cross(n, t1)
            ph = rng.random(M)*2*np.pi; c, sn = np.cos(ph)[:, None], np.sin(ph)[:, None]
            lx, ly = L[None, :, 0]*c-L[None, :, 1]*sn, L[None, :, 0]*sn+L[None, :, 1]*c
            D = (lx[..., None]*t1[:, None]+ly[..., None]*t2[:, None]+L[None, :, 2, None]*n[:, None]).reshape(-1, 3).astype(np.float32)
            O = np.repeat(X+n*2.2e-4, RAYS, 0).astype(np.float32)
            h = scene.run(O, D, query='INTERSECT', output=1); prim = h['primID']; miss = prim < 0
            Td[side] = (sh9(D.astype(float))*miss[:, None]).reshape(M, RAYS, 9).mean(1)
            vis[s, :, side] = miss.reshape(M, RAYS).mean(1).reshape(P, LV, LU)
            hit = np.where(~miss & (owner[prim] >= 0))[0]; pr = prim[hit]
            # barycentric -> (c,r) of the hit petal -> bilinear weights on the light grid
            o = owner[pr]; fl = pr % (2*nq); q = f[fl % nq]; iu, iv = q % MU, q//MU; up = fl >= nq
            u, v = h['u'][hit], h['v'][hit]            # weights of vertex 1 and 2
            cu = np.where(up, iu+u, iu+u+v)/(MU-1); cv = np.where(up, iv+u+v, iv+v)/(MV-1)
            gu, gv = np.clip(cu*(LU-1), 0, LU-1.001), np.clip(cv*(LV-1), 0, LV-1.001); i0, j0 = gu.astype(int), gv.astype(int); fu, fv = gu-i0, gv-j0
            hs = ((D[hit]*nT[pr]).sum(1) > 0).astype(int)      # seen side: 1 = back
            for di, dj, w in ((0, 0, (1-fu)*(1-fv)), (1, 0, fu*(1-fv)), (0, 1, (1-fu)*fv), (1, 1, fu*fv)):
                rows.append(side*M+hit//RAYS); cols.append(hs*M+o*LU*LV+(j0+dj)*LU+i0+di); wts.append(w/RAYS)
        from scipy.sparse import csr_matrix
        G = csr_matrix((np.concatenate(wts), (np.concatenate(rows), np.concatenate(cols))), shape=(2*M, 2*M))
        Tdir = Td.reshape(2*M, 9); Ti = np.zeros((2*M, 9, 3))
        for ch in range(3):
            e = Tdir.copy()
            for _ in range(BOUNCES):
                B = np.r_[rho[:, ch, None]*e[:M]+tau[:, ch, None]*e[M:], rho[:, ch, None]*e[M:]+tau[:, ch, None]*e[:M]]
                e = Tdir+G@B
            Ti[:, :, ch] = e-Tdir
        A = np.concatenate([Tdir, Ti.reshape(2*M, 27)], 1).reshape(2, P, LV, LU, 36)
        out[s] = A.transpose(1, 0, 2, 3, 4)
        print('state', s, 'mean visibility', vis[s].mean().round(3), 'heart', vis[s, :8].mean().round(3), 'ind/dir DC', (Ti[:, 0].mean(0)/Tdir[:, 0].mean()).round(3), flush=True)
    return out, vis

def pack(T, k=KPCA):
    A = T.reshape(-1, 36).astype(float); mu = A.mean(0); U, s, Vt = np.linalg.svd((A-mu)[::max(1, len(A)//40000)], full_matrices=False)
    B = Vt[:k]; C = (A-mu)@B.T; sc = np.abs(C).max(0); q = np.round(C/sc*127).astype(np.int8)
    R = (q/127*sc)@B+mu
    print('pca rms error %.4f of rms %.4f' % (np.sqrt(((R-A)**2).mean()), np.sqrt((A**2).mean())))
    return dict(coef=q.reshape(T.shape[:-1]+(k,)), basis=(B*sc[:, None]).astype(np.float32), mean=mu.astype(np.float32))

def write(path, T, vis, k=KPCA):
    """binary for the browser: uint32 header length, json header, basis f32, mean f32, coef i8, vis u8"""
    import json
    d = pack(T, k); h = json.dumps(dict(S=T.shape[0], P=T.shape[1], LV=LV, LU=LU, K=k)).encode(); h += b' '*(-len(h) % 4)
    raw = np.uint32(len(h)).tobytes()+h+d['basis'].tobytes()+d['mean'].tobytes()+d['coef'].tobytes()+(vis*255).round().astype(np.uint8).tobytes()
    open(path, 'wb').write(raw); import zlib; print(path, len(raw), 'deflated', len(zlib.compress(raw, 9)))

if __name__ == '__main__':
    out = sys.argv[1]; parts = [(dict(np.load(sys.argv[2])), pn.ROSE, albedo_rose)]
    if len(sys.argv) > 3:
        from rose_sepal_shape import ROSE_SEPAL
        parts.append((dict(np.load(sys.argv[3])), ROSE_SEPAL, albedo_leaf))
    T, vis = bake(parts); o = 0
    for (z, _, _), n in zip(parts, ('petals', 'sepals')):
        P = z['net'].shape[1]; write('%s_%s_light.bin' % (out, n), T[:, o:o+P], vis[:, o:o+P]); o += P
