# It’s New Year’s Day! (poem deck)

Interactive lesson built on Kenn Nesbitt’s New Year poem: 12 words, five verses with a living gouache picture for every line,
rhymes, missing verbs, learn by heart, the whole poem as a film, I will → I’ll, make / keep / break a promise, real promise or poem, my own promises, finish.

- `New_Year_Poem_offline.html` – the ready page, everything inside, works without the internet.
- `src/paint.js` – picture engine (WebGL): brush-stroke transitions, soft moving regions, flowing water, lights, particles.
- `src/scenes.js` – how each picture moves. `cam.far` / `cam.wide` move the hero out from under the text card (tablet / wide screen).
- `src/input.js` – taps, drags, red ink, protection from accidental touches. `src/app.js` – slides and games.
- `art/` – pictures: `split_sheet.py` cuts a painted sheet, `prepare_art.py` makes the web pictures, `art-prompts.md` keeps the briefs.
- `voice-script.md` – text for the voice-over; recordings go to `voice/` and are built in by `node build.mjs`.
