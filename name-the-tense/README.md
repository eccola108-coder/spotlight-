# Name the tense (Spotlight, workbook, Grammar Practice 5, exercise 2)

`Name_the_tense.html` is the lesson: one file, works offline.

The four dialogues of the book with their nine gaps. Every scene is bare wood at first. Under the dialogue stands a small
wooden machine: the pupil turns its reels (am / is / are … and the forms of the verb) until the right form is in the window,
and in questions changes the helper word and the person over. A right answer wakes the scene up; the word leaves the machine with an effect
that shows its rule (-ing and -s click on, the helper jumps in front in a question, not shrinks to n’t, lose turns into lost) and flies into
its gap. Then the pupil names the tense: the clock shows now, a calendar with the seasons the habit, a photograph the past, and a time line says it once more.
Text, gaps and their order are the book's; «Почему так?» and the translation open on demand, «Ответы» shows the whole text.

- `src/` – the page: `data.js` (dialogues, forms, key, reasons), `app.js` (the lesson), `machine.js` (reels and word effects, three.js),
  `player.js` (pictures), `index.html`, `style.css`; letters, sparks, touch protection, red pen and sounds come from `../add-ing/src`
- `render/` – the scenes, made in Blender's Python module: `people.py`, `worlds.py`, `shoot.py` / `all.sh` (render), `pack.py` (frames → WebP)
- `test/` – `lesson.mjs` does all nine gaps against a key, `touch.mjs` checks fingers, palm and Pencil, `rest.mjs [0-3]` no WebGL, text of the book, answers, reload, slow line, screen sizes

Build: `render/all.sh PYTHON_WITH_BPY FRAMES` (TOY_FONT = a bold .ttf), `python render/pack.py FRAMES PACK`,
`node build.mjs NODE_MODULES PACK RUBIK_BOLD_TTF` (absolute paths; needs three, esbuild, opentype.js, @fontsource-variable/rubik).
