# Technical contract (for everybody who builds a part)

Goal of the current stage: ONE rose taken all the way, at the level of a high-quality product film. The client is an English teacher who has rejected "plastic", "clay", too dark, and washed-out pictures. A technically correct but ordinary result is a failure. Look at your renders again and again with a cruel eye.
Main look reference: `/home/user/of-work/refs/rose_h/00.jpg` (florist rose: glowing gaps, thin pink rims, crumpled velvet, tight spiral heart). Colour of OUR rose: pale dusty pink (book photo: `/root/.claude/uploads/a9cc26ac-047a-57c2-b533-c55933ef6e08/f89fddbf-image.jpg`, bottom right). More refs in `/home/user/of-work/refs/rose/`. References are for study only, never used as texture.

## Rules
- Do NOT open any other folder of the repo `/home/user/spotlight-` (client's order). Work only in `/home/user/spotlight-/ordering-flowers` (scripts, small sources) and `/home/user/of-work` (downloads, builds, renders: `/home/user/of-work/build`, `/home/user/of-work/renders/<your part>`). Do not commit or push. Do not edit another agent's files; `blender/petalnet.py` is shared: ask main before changing it.
- Python: `/home/user/of-work/venv/bin/python` (3.13, bpy 5.3.1, numpy, scipy, numba, embreex, trimesh, opencv, skimage). `import bpy` works as a module; Cycles CPU. Node stuff in `/home/user/of-work/js` (three 0.188, esbuild, gltf-transform, meshoptimizer, sharp). KTX tools: `/home/user/of-work/ktx/KTX-Software-4.4.2-Linux-x86_64/bin` (set LD_LIBRARY_PATH to ../lib).
- Only 4 CPU cores shared by several agents: `nice -n 10`, `scene.render.threads_mode='FIXED'; threads=2`, previews <= 900 px and <= 64 samples + denoise. Large finals only when you are sure.
- Every script is deterministic (seeded) and rebuilds its outputs from zero with one command, documented in its docstring.
- Units: metres, Blender Z up. glTF export Y up. Normal maps OpenGL (+Y). Colour maps sRGB, all others linear.
- Deliver a list of files + the render(s) you judged yourself, with an honest list of remaining weaknesses.

## Room layout (Blender coords)
floor z=0; table top z=0.90, centre (0,0), 1.90 (x) x 0.80 (y); camera side is -y. Back wall inner face y=+0.62. Right wall inner face x=+1.55. Left wall x=-1.75. Ceiling z=3.0. Room depth to y=-3.2.
Window in the back wall: opening x -1.30..-0.15, z 1.02..2.75, reveal 0.22 deep, painted wooden frame, 2 columns x 4 rows of panes, sill board 6 cm into the room.
Sun travel direction d = (0.78, -0.46, -0.42) (normalised), soft: angular diameter 1.6 deg. Hero rose bloom centre: (0.45, -0.20, 1.17), stem goes down from it.
Portrait camera: 85 mm (36x27 mm sensor, 4:3), at about (0.25,-1.15,1.22) looking at the bloom; background = back wall right of the window.
Light groups, always kept separate and linear so they can be mixed at runtime: `sun` (through the window), `sky` (soft daylight through the window), `front` (large soft daylight from the shop front behind the camera, y=-2.9, 2.5x2 m).

## Petal net (see blender/petalnet.py, read it fully)
- A bloom = `net` float32 [S, P, NV, NU, 3]: S bloom states at q = linspace(0,1,S) (0 = bud, 1 = fully open), P petals ordered from the innermost (0) to the outermost, B-spline control points in the bloom frame: origin = centre of the receptacle top, +Z = flower axis, metres. Rose: NU=20, NV=22, S=5 or 6, P=38..42.
- Between states: Catmull-Rom over q for every control point (clamped ends). Staggering (outer petals open first, one after another) is built INTO the states.
- +normal of the sheet (du x dv) = adaxial = inner/upper side. a=0 is flat X<0.
- `variant` int [P] picks one of the 4 outlines of `petalnet.ROSE` (3 = narrower, for the heart). Patch vertices = `ROSE.patch_grid(k,nu,nv)` in flat coords -> `to_domain` -> `eval_net`. No other outline may be invented: textures are painted on exactly these outlines.
- Real thickness: final surface = P(a,b) +- n*h, h = half thickness (rose: 0.17 mm in the middle, 0.30 mm at the claw, falling smoothly to ~0.05 mm within the last 1.5 mm at the rim).
- npz keys: net, variant, age [P] 0..1, tone [P,3] small per-petal multiplicative colour variation around 1.

## Petal texture atlas (2048 x 2048, 2x2 tiles of 1024)
Pixel of flat (X,Y) of variant k: x = (k%2 + X + .5)*1024, y = (k//2 + 1 - Y)*1024 (tip up). Colours continue at least 24 px beyond the outline.
