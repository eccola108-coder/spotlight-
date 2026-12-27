"""bake_rose_petal - real Cycles bake of the rose petal relief (high poly, > 1 million triangles per tile) onto the flat real-time petal.

    nice -n 10 /home/user/of-work/venv/bin/python blender/bake_rose_petal.py        (rose_petal_tex.py calls it itself)

Needs build/tex/work/rose_petal_work.npz from textures/rose_petal_tex.py. Writes rose_petal_normal.png and rose_petal_orm.png,
and compares the baked normals with the analytic ones (derivative of the same height): the angle error is printed.
"""
import sys, os, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'textures'))
from petal_common import *
from petalnet import ROSE

def main(ao_samples=48, hi=1100):
    t0 = time.time(); W = np.load(OUT+'/work/rose_petal_work.npz'); H = list(W['h']); nor, ao, tris = bake_tiles(ROSE, H, OUT, 'rose_petal', hi=hi, ao_samples=ao_samples)
    N = nor*2-1; ln = np.linalg.norm(N, axis=-1, keepdims=True); bad = (ln[..., 0] < .6) | (N[..., 2] < .15); N /= ln+1e-9
    r = 1024; px = ROSE.tile*1000/r; An = pack_atlas([(lambda q: q/np.linalg.norm(q, axis=-1, keepdims=True))(shrink(normal_from_height(blur(h, .8), px/2), r)) for h in H])
    mask = W['mask'] > .5; err = np.degrees(np.arccos(np.clip((N*An).sum(-1), -1, 1))); e = err[mask]
    print(f'bake against analytic normal inside the petals: mean {e.mean():.2f} deg, p99 {np.percentile(e, 99):.2f}, max {e.max():.1f}; missed pixels {int((bad & mask).sum())}')
    sg = [np.corrcoef(N[..., i][mask], An[..., i][mask])[0, 1] for i in (0, 1)]; print('correlation x, y (sign check): %.4f %.4f' % tuple(sg)); assert min(sg) > .9
    # outside the baked skirt, and where a ray missed: the analytic normal, so that every texel up to the tile border is valid
    use = bad | (err > 25) | ~(cv2.dilate(mask.astype(np.uint8), np.ones((61, 61), np.uint8)) > 0); print(f'texels taken from the analytic normal: inside {int((use & mask).sum())}, outside {int((use & ~mask).sum())}'); N[use] = An[use]
    save8(OUT+'/rose_petal_normal.png', N*.5+.5)
    ao = np.where(use, 1, ao); lo = np.percentile(ao[mask], 98); ao = np.clip(ao/lo, 0, 1); print('AO p1/p50', np.percentile(ao[mask], [1, 50]).round(3))
    R = np.clip(ao*(1-.15*W['val']), 0, 1); save8(OUT+'/rose_petal_orm.png', np.stack([R, W['rough'], W['thick']], -1)); print(f'baked in {time.time()-t0:.0f} s')
    cv2.imwrite(OUT+'/work/bake_error.png', np.clip(err*12, 0, 255).astype(np.uint8)); return tris
if __name__ == '__main__': main()
