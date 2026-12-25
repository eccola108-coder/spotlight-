# Musical Statues – Spotlight 6, Module 5b, Exercise 8 (p. 49)

`Musical_Statues_5b_ex8.html` is the finished lesson: one file, works offline on an iPad, a computer or a big screen.

The idea: the picture from the book is a party that plays "musical statues". The music stops, everybody turns into a plaster statue, and only the right question (and answer) in the Present Continuous brings a person back to life.

- Questions follow the student's book, answers follow the teacher's key.
- `src/lessons.js` – all texts, answers and translations.
- `src/main.js` – pages, tasks and buttons; `src/input.js` – red pen and protection from accidental touches; `src/audio.js` – voices, water drops, a soft jazz trio.
- `src/party.js`, `world.js`, `figure.js`, `poses.js`, `rig.js`, `material.js`, `light.js`, `post.js` – the 3D party (Three.js).
- `sculpt/` – the people are sculpted in code (signed distance fields → meshes).
- `voice/` – recordings (Vibi, "Gigi" and "Arthur"), cut from the original takes and never stretched: stretching makes a voice sound as if in a bathroom. A question sounds only when ▶ or the question itself is tapped.

Build: `npm install`, `npm run sculpt` (makes `out/*.bin`, several minutes), `npm run build`.
