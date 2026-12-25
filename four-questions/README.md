# Four Questions – general, special, alternative and tag questions (Present Continuous, Spotlight 6, Module 5)

`Four_Questions.html` is the finished lesson: one file, works offline on an iPad, a computer or a big screen.

The idea: the table of word places from the grammar book (−1, 0, 1, 2) stands on every page. One sentence, *Tony is eating pizza.*, turns into four questions, and the pupil sees the words fly to their places. A fifth column, «хвостик», is for the question tag.

- Pages: 1 places · 2 Общий · 3 Специальный · 4 a question about any word (Что? Где? С кем? Кто?) · 5 Альтернативный · 6–7 Разделительный (+ − and − +) · 8 all four together · 9 "Which question is it?" (8 questions) · 10–13 build the question · 14 speaking.
- `src/data.js` – all texts, answers and translations; a word is `'text|voice|id'`, `*` marks the clue word.
- `src/main.js` – pages, the table, the flying words and buttons; `src/input.js` – red pen and protection from accidental touches; `src/audio.js` – voices and water drops.
- `art/` – pictures of my own 3D scenes; the café is made by `render/` (`cast.js` sculpts Tony, Sam, the pizza slice and the glass, `all.sh` renders the six pictures), the party photos come from `../musical-statues`.
- `voice/` – recordings (Vibi, "Gigi" asks, "Arthur" answers). They are recorded slowly from the start and never stretched afterwards: stretching makes a voice sound as if in a bathroom.

Build: `npm install` in `../musical-statues` once, then `node build.mjs` here.
