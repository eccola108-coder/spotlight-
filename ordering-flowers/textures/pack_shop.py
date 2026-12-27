"""pack_shop - shop shell for the browser: strips textures out of shop_shell.glb, converts lightmaps (EXR, irradiance/pi) to compact 8 bit, writes shop.json.
Lightmaps are stored gamma 2.2-ish: value = (texel^2) * range, so that dark corners keep their steps. usage: pack_shop.py
"""
import os, json, sys
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, numpy as np
B = '/home/user/of-work/build/'; W = B+'web/'; os.makedirs(W, exist_ok=True)
def lightmap(src, dst, size=None):
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)[..., :3].astype(np.float32); im = np.nan_to_num(np.maximum(im, 0))
    if size and size != im.shape[0]: im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
    r = float(np.percentile(im, 99.95)); q = np.sqrt(np.clip(im/r, 0, 1))
    n = np.random.default_rng(1).random(q.shape)-.5; cv2.imwrite(dst, np.clip(np.round(q*255+n*.8), 0, 255).astype(np.uint8)); print(os.path.basename(dst), 'range', round(r, 4)); return r
if __name__ == '__main__':
    print('see build_rose.sh')
