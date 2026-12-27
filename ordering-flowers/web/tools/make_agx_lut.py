"""Packs Blender's own AgX table (AgX_Base_sRGB.cube, 57^3) for the browser and prints the colour matrices.

  /home/user/of-work/venv/bin/python web/tools/make_agx_lut.py      -> web/assets/agx57.bin

Format: 57^3 uint32 little endian, red index fastest, R | G<<10 | B<<20, 10 bits each.
Source: AgX for Blender by Zijun Eary Zhou, after Troy Sobotka (see bpy datafiles/colormanagement).
"""
import pathlib, numpy as np, bpy
lut = pathlib.Path(bpy.utils.system_resource('DATAFILES'))/'colormanagement/luts/AgX_Base_sRGB.cube'
rows = [l.split() for l in lut.read_text().splitlines() if l and (l[0].isdigit() or l[0] == '-')]
a = np.array(rows, float); assert a.shape == (57**3, 3)
q = np.rint(np.clip(a, 0, 1)*1023).astype(np.uint32)
out = pathlib.Path(__file__).parents[1]/'assets/agx57.bin'
(q[:, 0] | q[:, 1] << 10 | q[:, 2] << 20).astype('<u4').tofile(out)

def prim(*xy):
    m = np.array([[x/y, 1, (1-x-y)/y] for x, y in xy]).T; w = np.array([.3127/.3290, 1, (1-.3127-.3290)/.3290])
    return m*np.linalg.solve(m, w)
r709, r2020 = prim((.64, .33), (.30, .60), (.15, .06)), prim((.708, .292), (.170, .797), (.131, .046))
xyz_e = np.array([[1.5250528, -.3159135, -.1226583], [-.5091526, 1.3333274, .1382844], [.0957153, .0508974, .7879558]])
inset = np.array([[.856627153315983, .0951212405381588, .0482516061458583], [.137318972929847, .761241990602591, .101439036467562], [.11189821299995, .0767994186031903, .811302368396859]])
to_log = inset@np.linalg.inv(r2020)@r709
for n, m in dict(TO_E=xyz_e@r709, TO_AGXLOG=to_log, AGXLOG_TO_E=xyz_e@r2020@np.linalg.inv(inset)).items():
    print(f'const mat3 {n} = mat3('+', '.join(f'{v:.8f}' for v in m.T.ravel())+');')
print(out, out.stat().st_size)
