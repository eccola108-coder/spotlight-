# Interrogative and negative (Spotlight, workbook, Grammar Practice 5, exercise 4)

`Interrogative_and_negative.html` is the lesson: one file, works offline.

The five sentences of the book, each with its two dotted lines. On the left stands a toy theatre where the sentence is being played; below it the
sentence lies in wooden blocks on a rail. The pupil moves the blocks with a finger (or taps a word and then its new place) and turns the little drum
at the end from . to ?
- question: the helper verb goes to the front, the first letters change, the curtain falls and shadows move behind it: is it so?
- negative: the block *not* is put in, clashes with its helper (are + not = aren’t) and the curtain opens on the same people *not* doing it
- *I’m* and *You’re* are two blocks that click together: pulled apart they show *am* and *are*

Sentences, instruction and order are the book's; «Почему так?» and the translation open on demand, «Ответы» shows everything.

- `src/` – the page: `data.js` (sentences, key, reasons), `judge.js` (right order and mark), `app.js` (the lesson), `rail.js` (blocks, drum, effects, three.js),
  `stage.js` (the theatre), `index.html`, `style.css`; letters, sparks, touch protection, red pen and sounds come from `../add-ing/src`, the wood from `../name-the-tense/src/machine.js`
- `render/` – the theatre and its ten plays, made in Blender's Python module: `theatre.py`, `shoot.py` / `all.sh` (render), `pack.py` (frames → WebP); the figures come from the two other decks
- `test/` – `lesson.mjs` does all ten answers against a key, `touch.mjs` checks fingers, palm and Pencil, `rest.mjs [0-4]` no WebGL, text of the book, answers, reload, slow line, screen sizes, the judge; `rush.mjs` leafs through everything fast

Build: `render/all.sh PYTHON_WITH_BPY FRAMES` (TOY_FONT = a bold .ttf), `python render/pack.py FRAMES PACK`,
`node build.mjs NODE_MODULES PACK RUBIK_BOLD_TTF` (absolute paths; needs three, esbuild, opentype.js, @fontsource-variable/rubik).
