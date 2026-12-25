# New Year Countdown

3D lesson for Spotlight 4, modules 1-4. `New_Year_Countdown.html` is one file and works offline.
Ready so far: task 1, "Open the presents!" (the tree on the town square, eight new words), task 4, "Where's the cat?" (the room), task 5, "What are they doing?" (the park), and the clock tower after each task ("What time is it?"). The other seven bulbs of the garland are placeholders.

- `src/`: the page
  - `app.js` lesson logic (tasks, presents, word tiles, clock), `index.html`, `style.css`, `input.js` touch protection, red pen and pointer, `sound.js` sleigh bells
  - `engine.js` renderer, camera flights, baked places, shadows, quality; `world.js` which place is on the screen and the way between places
  - `square3d.js` task 1: presents, what flies out of them, fireworks
  - `room3d.js` task 4 (`walk.js`: how the cat walks), `park3d.js` task 5 (`kid.js` skeleton and clothes of a child, `moves.js` what the children do, `looks.js` their colours), `tower3d.js` the clock
  - `shaders.js` materials and light, `unpack.js` reads the packed models
- `models/`: everything in the scenes is modelled in code
  - `textures.py` detail maps, `kit.py` modelling kit, `town.py` houses, lamps, firs, fences, `square.py`, `room.py`, `park.py`, `tower.py` the places, `toys.py` the presents and the things in them
  - `shapes.py` sculpting kit, `cat.py` the cat, `kids.py` the children, the snowman, the present and other things that move
  - `bake.py` light (Cycles, every lamp on its own), `pack.py` compact files for the page and the mix of the lamps (`MIX`), `flats.js` flat pictures for devices without 3D
- `assets/`: the packed models, light maps, flat pictures and the bells ("Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0)
- `fonts/`: Playpen Sans; `ipa-*.woff2` are the letters of the transcriptions cut out of Andika by SIL (both fonts: SIL Open Font License)
- `node build.mjs <folder with node_modules>`: packs everything into the HTML file (needs `three`, `fflate`, `esbuild`)

Rebuild the scene (Python packages: `bpy`, `pillow` for the first three steps; `numpy`, `scipy`, `scikit-image`, `pillow` for the cat and packing):

```
python models/textures.py tex
export TEX=tex FONT=Playpen-Bold.ttf               # any bold font file for the numbers of the clock
LM=2048 python models/bake.py geo park work-park   # the same for square, room (2048) and tower (768)
python models/bake.py trim park work-park          # not for the room
for l in sky moon lamp town key fire bulb; do LM=2048 python models/bake.py light park work-park $l 12; done      # room: also fill
python models/pack.py scene park work-park assets
python models/cat.py cat.npz; python models/pack.py cat cat.npz assets
python models/kids.py kids.npz; python models/pack.py kids kids.npz assets
python models/toys.py make toys.npz; python models/pack.py toys toys.npz assets       # toys.py needs bpy
python models/pack.py tex tex assets
node build.mjs .
```

For testing: `#t=1|4|5` opens a task, `#r=0..5` a round, `#q=0..3` fixes the quality level, `#one` loads only this task, `#flat` shows the version without 3D.
