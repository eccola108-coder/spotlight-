# Four Questions – general, special, alternative and tag questions (Present Continuous, Spotlight 6, Module 5)

`Four_Questions.html` is the finished lesson: one file, works offline on an iPad, a computer or a big screen.

The idea: the table of word places from the grammar book (−1, 0, 1, 2) stands on every page. One sentence, *Tony is eating pizza.*, turns into four questions, and the pupil sees the words fly to their places. A fifth column, «хвостик», is for the question tag.

- Pages: 1 places · 2 Общий · 3 Специальный · 4 a question about any word (Что? Где? С кем? Кто?) · 5 Альтернативный · 6–7 Разделительный (+ − and − +) · 8 all four together · 9 "Which question is it?" (8 questions) · 10–13 build the question · 14 speaking.
- `src/data.js` – all texts, answers and translations; a word is `'text|voice|id'`, `*` marks the clue word.
- `src/main.js` – pages, the table, the flying words and buttons; `src/input.js` – red pen and protection from accidental touches; `src/audio.js` – voices and water drops.
- `art/` – pictures of my own 3D scenes: the café (`tony`, `duo`, `room`; `-l` lying, `-p` standing screen) and the party with the stage (`photo1`–`photo4`, `party`). The party pictures are photos of the 3D scene in `../musical-statues`: the user prefers these people to the Blender ones. `render3d/` makes the café with Blender's Python module: `clay.py` turns soft shapes into smooth models, `kid.py` makes heads, eyes, hair and hands, `body.py` clothes and food, `cast.py` and `guests.py` the people and what they are doing, `cafe.py` and `party.py` the places, light and camera, `look.py` the materials. `sh render3d/all.sh folder python` renders everything (about 25 minutes on 4 cores), `python render3d/webp.py folder` puts the café pictures into `art/` (its party pictures stay in the folder). `python render3d/preview.py out.png liz` shows one person.
- `voice/` – recordings (Vibi, "Gigi" asks, "Arthur" answers). They are recorded slowly from the start and never stretched afterwards: stretching makes a voice sound as if in a bathroom.

Build: `npm install` in `../musical-statues` once, then `node build.mjs` here.
