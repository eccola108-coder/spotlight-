# The Birthday Picture (Spotlight 6, Module 5b, Ex. 9, Portfolio)

One offline page, `Birthday_Picture_5b_ex9.html`: pupils build a girl's birthday party in 3D and write a paragraph of about 70 words in the Present Continuous.

The birthday girl is always Nastya. 1. Task and plan. 2. Her age and the place. 3. "Who is at the party?": tap a portrait and the guest comes (three guests or more); every guest gets a page. Then: who is doing what: choose → the person does it → make the sentence from word tiles → the paragraph grows. Title. "Say cheese!": a photo of this very party with the paragraph. Tell the story again (verbs hidden). Now you: beginnings of sentences and a checklist. With all six guests there are 15 pages.

The actions of Mum, Dad, the friends and Tom are the words of the book ("make preparations" was added at the teacher's wish): page 47, ex. 6 (blow a party horn, talk on the mobile, dance, play the drums, eat a sandwich, bring a cake) and page 49, ex. 8 (take pictures, sing, throw streamers, perform tricks).

- `node sculpt/cast.js [names]` bakes the family and the things into `out/`; Dad, Nastya and Tom have two faces, `…A` (a smile) and `…O` ("oh") (Steve and Liz come from `../musical-statues/sculpt`).
- `node build.mjs` makes the page. It needs `npm i` in `../musical-statues`, `out/note.bin` and `out/pair.bin` there, and `camera phone box lid teddy stool balloon` in `../guess-game/out`.
- `node check.mjs` counts the words of every possible paragraph, for all sets of three guests or more (67–86); a small party gets one or two extra sentences (`more` in `src/lessons.js`).
- `src/acts.js` movements, `src/party.js` the scene and the camera, `src/room.js` living room and garden, `src/lessons.js` all texts, `src/main.js` pages.
- Voice: none yet. Put `voice/<id>.mp3` (ids in `src/lessons.js`, for example `mum_photo`) and build again: a tap on a sentence reads it and ▶ appears in the bar.
