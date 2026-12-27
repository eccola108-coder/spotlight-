"""patches - real-time petal shells (one per outline): grid on the outline, two faces with real thickness and a closed rim."""
import numpy as np, petalnet as pn

def half_thickness(shape, k, G, core=.17e-3, claw=.30e-3, rim=.05e-3, fall=1.5e-3):
    from scipy.spatial import cKDTree
    O = shape.outline(k, 4000); O = O[O[:, 1] > .02]
    d = cKDTree(O).query(G.reshape(-1, 2))[0].reshape(G.shape[:2])*shape.tile
    x = np.clip(d/fall, 0, 1); s = x*x*(3-2*x); y = np.clip(G[..., 1]/.25, 0, 1)
    return (rim+(core-rim)*s)*(1+(claw/core-1)*(1-y)**2)

def shell(shape, k, nu, nv, core=.17e-3, **kw):
    G = shape.patch_grid(k, nu, nv); a, b = shape.to_domain(G[..., 0], G[..., 1]); h = half_thickness(shape, k, G, core, **kw)/core
    c, r = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv))
    uv = np.stack([G[..., 0]+.5, G[..., 1]], -1); n = nu*nv; id = np.arange(n).reshape(nv, nu)
    A, B, C, D = id[:-1, :-1].ravel(), id[:-1, 1:].ravel(), id[1:, 1:].ravel(), id[1:, :-1].ravel()
    top = np.r_[np.c_[A, B, C], np.c_[A, C, D]]; bot = top[:, ::-1]+n
    loop = np.r_[id[0, :], id[1:, -1], id[-1, -2::-1], id[-2:0:-1, 0]]; l2 = np.roll(loop, -1)   # counter-clockwise
    rim = np.r_[np.c_[loop, loop+n, l2+n], np.c_[loop, l2+n, l2]]
    dup = lambda x: np.concatenate([x.reshape(n, -1)]*2).astype(np.float32)
    return dict(dom=dup(np.stack([a, b], -1)), lit=dup(np.stack([c, r], -1)), uv=dup(uv), h=np.r_[h.ravel(), -h.ravel()].astype(np.float32),
                flat=dup(G), index=np.r_[top, bot, rim].astype(np.uint32))
