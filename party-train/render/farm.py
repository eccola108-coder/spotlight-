"""python3 farm.py out_dir w h spp room…  — all the frames of a room (NN.png); what is there already is not made again"""
import sys, os, time; from train import *
out, w, h, spp = sys.argv[1], *map(int, sys.argv[2:5])
for n in sys.argv[5:]:
    T = time.time(); d = f'{out}/{n}'; os.makedirs(d, exist_ok=True); N_, pp, fps = INFO[n]; ts = [i / (2 * (N_ - 1)) for i in range(N_)] if pp else [i / N_ for i in range(N_)]
    need = [i for i in range(N_) if not os.path.exists(f'{d}/{i:02d}.png')]
    if not need: continue
    RNG.bit_generator.state = np.random.default_rng(7).bit_generator.state; clean(); setup(w, h, spp); pose = S[n](); camera()
    for i in need:
        if os.path.exists(f'{d}/{i:02d}.png'): continue
        pose(ts[i]); place_all(); shoot(f'{d}/tmp{os.getpid()}.png'); os.replace(f'{d}/tmp{os.getpid()}.png', f'{d}/{i:02d}.png')
    print(n, len(need), 'took %.0f' % (time.time() - T), flush=True)
