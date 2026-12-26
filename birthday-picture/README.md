# The Birthday Picture (Spotlight 6, Module 5b, Ex. 9, Portfolio)

One offline page, `Birthday_Picture_5b_ex9.html`: pupils build a girl's birthday party in 3D and write a paragraph of about 70 words in the Present Continuous.

1. Task and plan. 2. Name, age, place. 3–10. Who is doing what: choose → the person comes and does it → make the sentence from word tiles → the paragraph grows. 11. Title. 12. "Say cheese!": a photo of this very party with the paragraph. 13. Tell the story again (verbs hidden). 14. Now you: beginnings of sentences and a checklist.

- `node sculpt/cast.js [names]` bakes the family and the things into `out/` (Steve and Liz come from `../musical-statues/sculpt`).
- `node build.mjs` makes the page. It needs `npm i` in `../musical-statues`, `out/note.bin` and `out/pair.bin` there, and `camera phone box lid teddy stool balloon` in `../guess-game/out`.
- `node check.mjs` counts the words of every possible paragraph (68–83).
- `src/acts.js` movements, `src/party.js` the scene and the camera, `src/room.js` living room and garden, `src/lessons.js` all texts, `src/main.js` pages.
- Voice: none yet. Put `voice/<id>.mp3` (ids in `src/lessons.js`, for example `mum_photo`) and build again: a tap on a sentence reads it and ▶ appears in the bar.
