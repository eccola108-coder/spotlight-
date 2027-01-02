# The correct order

Spotlight 6, workbook, Grammar Practice 5, exercise 5: *Put the words in the correct order. What tense is it?*
`Correct_order.html` is the whole lesson in one file; it works offline.

**What the pupil does.** The words of a sentence stand mixed on the shelves, in the order of the book. They are tapped or pulled onto the two rails.
«Проверить» (or a tap on the ball) sends the ball off: it jumps from word to word, and at the first word in the wrong place it slips off; the word turns red with a cross.
When the order is right, the shelves turn into four planks: *What tense is it?* On the right plank the ball rolls into the glass pipe and on into the room, which fills the screen and comes to life.
The translation and «Почему так?» open only on request. «Все предложения» shows the house with its four rooms and all the answers.

| file | what it does |
|---|---|
| `src/data.js` | the exercise as printed, all orders that are right, tense, translation, reasons |
| `src/judge.js` | compares a row with the right orders and finds the first wrong word |
| `src/run.js` | shelves, rails, words, planks, pipe and ball (three.js) |
| `src/room.js` | plays the rendered pictures; the front of the house and the ball that wakes its rooms |
| `src/app.js`, `index.html`, `style.css` | pages, buttons, fingers, sizes |
| `render/` | the pictures: `rooms.py` (scenes, Blender), `shoot.py`, `all.sh`, `pack.py` (PNG → WebP patches) |

Shared with the other decks: `add-ing/src` (letters, particles, sounds, pen, touch), `name-the-tense/src/machine.js`.

**Build**

```
TOY_FONT=Rubik-700.ttf render/all.sh PYTHON_WITH_BPY RENDERS 1440 12
python render/pack.py RENDERS PACK
node build.mjs NODE_MODULES PACK Rubik-700.ttf      # three, esbuild, opentype.js, @fontsource-variable/rubik
```

**Tests** (Playwright): `node test/lesson.mjs` (all four like a pupil), `test/touch.mjs` (fingers, palm, Pencil, pen), `test/rest.mjs` (no WebGL, text of the book, slow line, seven screen sizes, the judge), `test/rush.mjs` (leafing fast).
