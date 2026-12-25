"""python webp.py folder-with-png : the café → ../art/*.webp (the party photos in art/ come from ../musical-statues)"""
import sys, os, glob; from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)) + '/../art/'
for f in sorted(f for n in ('duo', 'tony', 'room') for f in glob.glob(f'{sys.argv[1]}/{n}-?.png')): o = A + os.path.basename(f)[:-3] + 'webp'; Image.open(f).convert('RGB').save(o, quality=86, method=6); print(os.path.basename(o), os.path.getsize(o) // 1024, 'KB')
