"""python webp.py folder-with-png : → ../art/*.webp"""
import sys, os, glob; from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)) + '/../art/'
for f in sorted(glob.glob(sys.argv[1] + '/*.png')): o = A + os.path.basename(f)[:-3] + 'webp'; Image.open(f).convert('RGB').save(o, quality=86, method=6); print(os.path.basename(o), os.path.getsize(o) // 1024, 'KB')
