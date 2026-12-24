"""Soft bloom around lights + tiny grade; PNG in, WebP/PNG out"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
def grade(im, bloom=.55):
    a = np.asarray(im.convert('RGB')).astype('f4')/255; w = a.shape[1]
    l = a.max(2, keepdims=True); m = np.clip((l-.80)/.2, 0, 1)**1.5; h = a*m
    g = sum(np.stack([gf(h[..., c], w*s) for c in range(3)], 2)*k for s, k in ((.004, .5), (.014, .55), (.045, .5)))
    a = 1-(1-a)*(1-np.clip(g*bloom, 0, .85)); return Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('u1'))
if __name__ == '__main__': grade(Image.open(sys.argv[1])).save(sys.argv[2])
