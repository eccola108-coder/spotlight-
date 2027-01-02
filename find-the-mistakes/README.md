# Find the mistakes

Spotlight 6, workbook, Grammar Practice 5, exercise 6: *Find and correct the mistakes in the sentences below.*
`Find_the_mistakes.html` is the whole lesson in one file; it works offline.

**What the pupil does.** The sentence of the book stands in wooden words. The pupil holds the magnifying glass over a word (it really magnifies) or just taps the word.
A word that is right turns red with a cross. At a mistake the board on the wall turns round and the word flies up into the repair shop:
its wrong part becomes a reel with the forms of the same word; the reel is turned, and the mallet (or «Проверить») knocks the form in. In sentence 2 one word is too many: it goes into the bin.
Every wheel on the wall stands for one mistake (sentence 4 has two); it turns to brass when the mistake is put right. Then light runs into the picture, which fills the screen and comes to life.
The translation and «Почему так?» open only on request. «Все предложения» shows the alarm clock with its five windows, all the sentences and the answers; when all five are right, the alarm rings.

**The key** was made without the teacher's book: 1 is → are · 2 without *is* · 3 don't → didn't · 4 somebody → anybody, myself → herself · 5 something → anything.
In sentence 3 *the* before New Year's Eve may be taken out as well, but nobody has to find it; the finished sentence shows it in brackets.

| file | what it does |
|---|---|
| `src/data.js` | the exercise as printed, the mistakes, the forms on the reels, translation, reasons |
| `src/judge.js` | which word is a mistake, and the sentence as it stands now |
| `src/bench.js` | words, rails, the board on the wall, reel, mallet, bin (three.js) |
| `src/lens.js` | the magnifying glass: draws what lies under it a second time, larger |
| `src/clock.js`, `src/player.js` | the alarm clock; the player of the rendered pictures |
| `src/app.js`, `index.html`, `style.css` | pages, buttons, fingers, sizes |
| `render/` | the pictures: `pictures.py` (scenes, Blender), `shoot.py`, `all.sh`, `pack.py` (PNG → WebP patches) |

Shared with the other decks: `add-ing/src` (letters, particles, sounds, pen, touch), `name-the-tense/src/machine.js`, `correct-order/render` (rooms, people, packer).

**Build**

```
TOY_FONT=Rubik-700.ttf render/all.sh PYTHON_WITH_BPY RENDERS 1440 12
python render/pack.py RENDERS PACK
node build.mjs NODE_MODULES PACK Rubik-700.ttf      # three, esbuild, opentype.js, @fontsource-variable/rubik
```

**Tests** (Playwright): `node test/lesson.mjs` (all five like a pupil), `test/touch.mjs` (fingers, palm, Pencil, pen), `test/rest.mjs` (no WebGL, text of the book, slow line, seven screen sizes, the judge), `test/rush.mjs` (leafing fast).
