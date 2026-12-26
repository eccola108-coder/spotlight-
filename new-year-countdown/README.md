# New Year Countdown

3D lesson for Spotlight 4, modules 1-4. `New_Year_Countdown.html` is one file and works offline.
All ten tasks: task 1, "Open the presents!" (the tree on the town square, eight new words), task 2, "What's missing?" (the window of the toy shop, "Close your eyes!", four rounds), task 3, "Put the months in order!" and "What month is it?" (the house with twelve windows, six clues), task 4, "Where's the cat?" (the room), task 5, "What are they doing?" (the park), task 6, "How often?" (Santa's room, a week calendar, five sentences), task 7, "How many or how much?" (the festive kitchen, eight kinds of food), task 8, "Bob is taller than Tim" (two snowmen, the endings er, ger, ier), task 9, "Party rules" (the porch of the party house, must and mustn't, five rules), task 10, "My New Year" (a snow globe that fills with what the pupil chooses in seven sentences), the clock tower after each task ("What time is it?"). Questions, words and finished sentences are read aloud on demand (the yellow button or a tap on the text), never by themselves. At midnight a touch of the sky lets off fireworks.

- `src/`: the page
  - `app.js` lesson logic (tasks, presents, word tiles, clock), `index.html`, `style.css`, `input.js` touch protection, red pen and pointer, `sound.js` sleigh bells and the voice, `voice.js` where each phrase stands in the recording
  - `engine.js` renderer, camera flights, baked places, shadows, quality; `world.js` which place is on the screen and the way between places
  - `square3d.js` task 1: presents, what flies out of them, fireworks
  - `shop3d.js` task 2: the toys, the velvet curtain, the children who cover their eyes
  - `months3d.js` task 3: the windows, their light and the tiny scenes in them; `lift` raises the clock tower behind this high house
  - `room3d.js` task 4 (`walk.js`: how the cat walks), `park3d.js` task 5 (`kid.js` skeleton and clothes of a child, `moves.js` what the children do, `looks.js` their colours), `tower3d.js` the clock
  - `santa3d.js` task 6: Santa's week calendar and what Santa does; the page writes the days of the week over the plates of the calendar (`days()`)
  - `feast3d.js` task 7: the food on the shelf, how it hops off and falls on the table, the children at the table
  - `yard3d.js` task 8: the snowmen Bob and Tim, how Bob changes
  - `porch3d.js` task 9: what the boy, the girl and the cat do for every rule, the hat that falls on the boy's head; `cat.js` the cat when it only sits and looks
  - `globe3d.js` task 10: the glass ball, the snow in it, who does what for every chosen word; `mine.js` colours of its things and the bulbs of the tree; `fireworks.js` the fireworks at midnight (2D canvas over the scene)
  - `shaders.js` materials and light, `unpack.js` reads the packed models
- `models/`: everything in the scenes is modelled in code
  - `textures.py` detail maps, `kit.py` modelling kit, `town.py` houses, lamps, firs, fences, `square.py`, `shop.py`, `house.py`, `room.py`, `park.py`, `tower.py` the places, `toys.py` the presents and the things in them, `window_toys.py` the toys in the shop window (the teddy bear is in `kids.py`), `month_scenes.py` the twelve scenes in the windows of the house
  - `santahouse.py` Santa's room, `santa.py` Santa (same skeleton as the children), `santa_things.py` the glass, the biscuit, the guitar and what stands in the pockets
  - `feast.py` the festive kitchen, `food.py` the eight kinds of food
  - `yard.py` the yard of the snowmen, `snowmen.py` Bob and Tim
  - `porch.py` the porch of the party house, `party.py` the boy's hair without the hat, the chocolate, the small present, the bubble "Thank you!"
  - `globe.py` the stand of the snow globe and the evening round it, `mine.py` the things that grow in the globe (tree, baubles, lights, stars, table, cake, salad, TV, toy box, bowl, plates, funny faces), `flatglobe.py` its flat pieces
  - `shapes.py` sculpting kit, `cat.py` the cat, `kids.py` the children, the snowman, the present and other things that move
  - `bake.py` light (Cycles, every lamp on its own), `pack.py` compact files for the page and the mix of the lamps (`MIX`), `flats.js` flat pictures for devices without 3D (task 2: the pictures without one toy are only small patches over the picture of the whole window), `patch.py` flat pictures that are only small patches over a base picture (task 6), `voice.py` cuts the recordings into phrases
- `assets/`: the packed models, light maps, flat pictures and the bells ("Sleigh bells.wav" by The Midnite Wolf, Wikimedia Commons, CC0) and the voice (Vibi, "Gigi - Children's Book Narration", eleven_v4)
- `fonts/`: Playpen Sans; `ipa-*.woff2` are the letters of the transcriptions cut out of Andika by SIL (both fonts: SIL Open Font License)
- `node build.mjs <folder with node_modules>`: packs everything into the HTML file (needs `three`, `fflate`, `esbuild`)

Rebuild the scene (Python packages: `bpy`, `pillow` for the first three steps; `numpy`, `scipy`, `scikit-image`, `pillow` for the cat and packing):

```
python models/textures.py tex
export TEX=tex FONT=Playpen-Bold.ttf               # any bold font file for the numbers of the clock
LM=2048 python models/bake.py geo park work-park   # the same for square, room (2048), shop, house, santahouse and feast (1536) and tower (768)
python models/bake.py trim park work-park          # not for the room
for l in sky moon lamp town key fire bulb; do LM=2048 python models/bake.py light park work-park $l 12; done      # room: also fill; shop: fill, no fire; house: neither
python models/pack.py scene park work-park assets
python models/cat.py cat.npz; python models/pack.py cat cat.npz assets
python models/kids.py kids.npz; python models/pack.py kids kids.npz assets
python models/toys.py make toys.npz; python models/pack.py toys toys.npz assets       # toys.py needs bpy
python models/window_toys.py make window.npz; python models/pack.py toys window.npz assets window
python models/santa.py santa.npz; python models/pack.py kids santa.npz assets nick
python models/santa_things.py make things.npz; python models/pack.py toys things.npz assets things     # needs bpy and TEX
python models/food.py make food.npz; python models/pack.py toys food.npz assets food     # needs bpy, TEX and FONT
python models/snowmen.py snowmen.npz; python models/pack.py kids snowmen.npz assets snowmen
python models/voice.py recordings assets src                                          # needs ffmpeg
python models/pack.py tex tex assets
node build.mjs .
```

For testing: `#t=1..8` opens a task, `#r=0..5` a round, `#q=0..3` fixes the quality level, `#one` loads only this task, `#flat` shows the version without 3D.
