"""python3 farm.py out_dir w h spp room…  — all the frames of a room (NN.png) and its shadows (sNN.png); what is there already is not made again"""
import sys, os, time; from scenes import *
out, w, h, spp = sys.argv[1], *map(int, sys.argv[2:5]); SHADOW = ('asfor', 'busy', 'excited', 'horn', 'council')
for n in sys.argv[5:]:
    T = time.time(); d = f'{out}/{n}'; os.makedirs(d, exist_ok=True); N_, pp, fps = INFO[n]; ts = [i / (2 * (N_ - 1)) for i in range(N_)] if pp else [i / N_ for i in range(N_)]
    need = [i for i in range(N_) if not os.path.exists(f'{d}/{i:02d}.png')]; sh = [i for i in range(N_) if (n in SHADOW or i == N_ // 4) and not os.path.exists(f'{d}/s{i:02d}.png')]
    if not need and not sh: continue
    RNG.bit_generator.state = np.random.default_rng(7).bit_generator.state; clean(); setup(w, h, spp); pose = S[n](); camera()
    for i in need:
        if os.path.exists(f'{d}/{i:02d}.png'): continue
        pose(ts[i]); place_all(); shoot(f'{d}/tmp{os.getpid()}.png'); os.replace(f'{d}/tmp{os.getpid()}.png', f'{d}/{i:02d}.png')
    if sh:
        for m in bpy.data.objects:
            if m.type not in ('CAMERA',) and not m.get('act'): m.hide_render = True
        k = bpy.data.materials.new('shadow'); k.use_nodes = True; k.node_tree.nodes.clear(); e = k.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); o = k.node_tree.nodes.new('ShaderNodeOutputMaterial'); k.node_tree.links.new(e.outputs[0], o.inputs[0]); SC.view_layers[0].material_override = k; SC.cycles.samples = 6; SC.cycles.use_denoising = False; SC.render.film_transparent = True; SC.render.image_settings.color_mode = 'RGBA'
        for i in sh: pose(ts[i]); place_all(); shoot(f'{d}/tmp{os.getpid()}.png'); os.replace(f'{d}/tmp{os.getpid()}.png', f'{d}/s{i:02d}.png')
        SC.view_layers[0].material_override = None; SC.cycles.use_denoising = True; SC.render.film_transparent = False; SC.render.image_settings.color_mode = 'RGB'
    print(n, len(need), len(sh), 'took %.0f' % (time.time() - T), flush=True)
