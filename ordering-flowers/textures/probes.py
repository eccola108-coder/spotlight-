"""probes - light probes (equirect EXR, Blender axes) -> small binaries for the browser.
out: <name>.lobes.f32  256 fibonacci directions x RGB, radiance averaged with a smooth kernel (soft light of flowers)
     <name>.env.rgbe   256 x 128 RGBE equirect in three.js layout (reflections)
usage: probes.py outdir in.exr [in.exr ...]
Pixel -> direction: see AXIS (image centre = +Y, to the right = +X, up = +Z).
"""
import sys, os
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, numpy as np
N = 256; GA = np.pi*(3-np.sqrt(5)); i = np.arange(N); z = 1-(2*i+1)/N; r = np.sqrt(1-z*z)
LOBE = np.c_[r*np.cos(i*GA), r*np.sin(i*GA), z]

def directions(h, w, axis=None):
    """unit direction (Blender axes) of every pixel; axis(lon,lat) from the bake script"""
    u = (np.arange(w)+.5)/w; v = (np.arange(h)+.5)/h; lon = (u-.5)*2*np.pi; lat = (.5-v)*np.pi
    lon, lat = np.meshgrid(lon, lat); return axis(lon, lat), np.cos(lat)

# default: longitude 0 (image centre) = +Y, growing to the right = +X
AXIS = lambda lon, lat: np.stack([np.sin(lon)*np.cos(lat), np.cos(lon)*np.cos(lat), np.sin(lat)], -1)

def rgbe(a):
    m = a.max(-1); e = np.zeros_like(m); s = np.zeros_like(m); k = m > 1e-9
    f, x = np.frexp(m[k]); s[k] = f*256/m[k]; e[k] = x+128
    return np.dstack([np.clip(a*s[..., None], 0, 255), e]).astype(np.uint8)

def convert(path, out, axis=AXIS):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)[..., 2::-1].astype(np.float32); h, w = im.shape[:2]; D, c = directions(h, w, axis)
    im = np.nan_to_num(im); name = os.path.join(out, os.path.splitext(os.path.basename(path))[0])
    d, W, L = D.reshape(-1, 3), c.ravel(), im.reshape(-1, 3); acc = np.zeros((N, 3)); ws = np.zeros(N)
    k = 90.                                              # kernel ~ lobe spacing
    for j in range(0, len(d), 20000):
        g = np.exp(k*(d[j:j+20000]@LOBE.T-1))*W[j:j+20000, None]; acc += g.T@L[j:j+20000]; ws += g.sum(0)
    lob = (acc/ws[:, None]); e0 = (L*W[:, None]).sum(0)/W.sum(); lob *= e0/lob.mean(0)
    lob.astype(np.float32).tofile(name+'.lobes.f32')
    # three.js equirect: u = atan2(dir.z, dir.x)/2pi + .5, v = asin(dir.y)/pi + .5, dir = (x, z, -y) of Blender, row 0 = bottom
    H, W2 = 128, 256; u = ((np.arange(W2)+.5)/W2-.5)*2*np.pi; v = ((np.arange(H)+.5)/H-.5)*np.pi; U, V = np.meshgrid(u, v)
    x, zt, y = np.cos(U)*np.cos(V), np.sin(U)*np.cos(V), np.sin(V); B = np.stack([x, -zt, y], -1)
    lon, lat = np.arctan2(B[..., 0], B[..., 1]), np.arcsin(np.clip(B[..., 2], -1, 1))
    small = cv2.GaussianBlur(np.concatenate([im, im, im], 1), (0, 0), w/W2*.6)
    e = cv2.remap(small, ((lon/(2*np.pi)+.5)*w-.5+w).astype(np.float32), ((.5-lat/np.pi)*h-.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    rgbe(e).tofile(name+'.env.rgbe'); print(name, 'mean radiance', e0.round(4), 'max', L.max(0).round(2))
if __name__ == '__main__':
    for p in sys.argv[2:]: convert(p, sys.argv[1])
