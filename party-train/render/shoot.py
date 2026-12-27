"""python3 shoot.py scene out.png t[,t…] [w h spp]   — one photograph or a strip of them"""
import sys, time; from train import *
T = time.time(); n, out, ts = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3].split(',')]; w, h, spp = [int(v) for v in (sys.argv[4:7] or (960, 720, 8))]
RNG.bit_generator.state = np.random.default_rng(7).bit_generator.state; clean(); setup(w, h, spp); pose = S[n](); camera(); t1 = time.time(); fs = []
for i, t in enumerate(ts): pose(t); place_all(); f = out if len(ts) == 1 else out[:-4] + '_%d.png' % i; shoot(f); fs.append(f)
if len(fs) > 1:
    from PIL import Image; I = [Image.open(f).convert('RGB') for f in fs]; Z = Image.new('RGB', (w * len(I), h)); [Z.paste(im, (i * w, 0)) for i, im in enumerate(I)]; Z.save(out)
print(n, 'build %.1f render %.1f' % (t1 - T, time.time() - t1))
