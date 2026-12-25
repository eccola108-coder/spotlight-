# New Year Countdown

3D lesson for Spotlight 4, modules 1-4. `New_Year_Countdown.html` is one file and works offline.
Ready so far: task 4, "Where's the cat?" (the room). The other nine bulbs of the garland are placeholders.

- `src/`: the page. `app.js` lesson logic, `world.js` camera, cat and scene (Three.js), `shaders.js` materials and light, `input.js` touch protection, red pen and pointer, `sound.js` water drops
- `models/`: everything in the scene is modelled in code. `textures.py` detail maps, `kit.py` modelling kit, `room.py` the room and the town, `cat.py` the cat, `bake.py` light (Cycles), `pack.py` compact files for the page, `flats.js` flat pictures for devices without 3D
- `assets/`: the packed models, light maps and flat pictures
- `node build.mjs <folder with node_modules>`: packs everything into the HTML file (needs `three`, `fflate`, `esbuild`)

Rebuild the scene (Python packages: `bpy`, `pillow` for the first three steps; `numpy`, `scipy`, `scikit-image`, `pillow` for the cat and packing):

```
python models/textures.py tex
TEX=tex LM=2048 python models/bake.py geo work
for l in rest key fire bulb; do TEX=tex LM=2048 python models/bake.py light work $l 12; done
python models/cat.py cat.npz
python models/pack.py work cat.npz tex assets
node build.mjs .
```

For testing: `#r=0..5` opens a round, `#q=0..3` fixes the quality level, `#flat` shows the version without 3D.
