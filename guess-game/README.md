# What are you doing? – a guessing game (Spotlight 6, Module 5b, GAME, p. 49)

`What_are_you_doing_5b_game.html` is the finished page: one file, works offline.

Milo the mime says where he is ("I'm at a party. What am I doing?") and shows an action with invisible things.
The class chooses a question. He answers "No, I'm not." or "Yes, I am! I'm taking pictures." – and then the invisible thing appears.

* pages 1–10: ten rounds with four questions each
* page 11: "What is Milo doing?" – ten photos, "He is …"
* page 12: "Now you!" – secret cards: a pupil looks at a card and shows the action, the others ask

## How it is made
* `sculpt/cast.js` models Milo, his gloves and all the things as clay figures (`node sculpt/cast.js`, results in `out/`). It uses the tools of `../musical-statues/sculpt`.
* `src/acts.js` every action as a looping pose; `src/milo.js` the skeleton that glides between poses; `src/stage.js` the stage, the places, the camera.
* `src/lessons.js` rounds, questions and translations; `src/main.js` pages and buttons; `src/audio.js`, `src/input.js` voices, red pen, touch protection.
* `voice/` recordings (Vibi: Gigi asks, Arthur is Milo), cut from the original takes and never stretched: stretching makes a voice sound as if in a bathroom.
* `node build.mjs` packs everything into the page. It needs `npm install` in `../musical-statues` and the three figures `table`, `note`, `pair` in `../musical-statues/out` (`npm run sculpt` there).
