# Add -ing (Spotlight, workbook, Grammar Practice 5, exercise 1)

`Add_ing.html` is the lesson: one file, works offline.

Every verb is a bare wooden toy that stands still. When the pupil picks the right box of the book's table, light streams
from it: the toy gets its colours and comes to life. Then the letters are changed by hand, each rule with its own effect
(the consonant splits in two, the e falls to pieces, i and e whirl into y, light runs along a word that stays as it is),
-ing flies in, clicks on, and the toy jumps for joy.
Verbs, boxes and their order are the book's; the rules behind «Почему так?» and the translations open on demand.

- `src/` – the page: `data.js` (verbs, boxes, rules), `app.js` (the lesson), `letters.js` (3D letters, three.js),
  `magic.js` (sparks, splinters, rings, smoke),
  `clips.js` (pictures), `input.js` (touch protection), `ink.js` (red pen), `sound.js` (water drops)
- `render/` – the toys, made in Blender's Python module: `toy.py` (figure, wood, light), `scenes.py` (12 verbs and the cover),
  `shoot.py` / `all.sh` (render), `pack.py` (frames → WebP)
- `test/` – `lesson.mjs` does all twelve verbs against a key, `touch.mjs` checks fingers, palm and Pencil, `rest.mjs` no WebGL, reload, answers, slow line, screen sizes

Build: `render/all.sh PYTHON_WITH_BPY FRAMES` (TOY_FONT = a bold .ttf), `python render/pack.py FRAMES PACK`,
`node build.mjs NODE_MODULES PACK RUBIK_BOLD_TTF` (needs three, esbuild, opentype.js, @fontsource-variable/rubik).
