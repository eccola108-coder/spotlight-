# It’s New Year’s Day! (poem deck)

Interactive lesson built on Kenn Nesbitt’s New Year poem: 12 words, five verses with a living gouache picture for every line,
rhymes, missing verbs, learn by heart, the whole poem as a film, I will → I’ll, make / keep / break a promise, real promise or poem, my own promises, finish.

- `New_Year_Poem_offline.html` – the ready page, everything inside, works without the internet.
- `src/paint.js` – picture engine (WebGL): brush-stroke transitions, soft moving regions, flowing water, lights, particles.
- `src/scenes.js` – how each picture moves. `cam.far` / `cam.wide` move the hero out from under the text card (tablet / wide screen).
- Listening: a tap on a word or a line reads it at once; the round ▶ in the bottom bar, next to the pen, reads the whole verse; a tap on it or on the picture pauses.
- `src/input.js` – taps, drags, red ink, protection from accidental touches. `src/app.js` – slides and games.
- `art/` – pictures: `split_sheet.py` cuts a painted sheet, `prepare_art.py` makes the web pictures, `art-prompts.md` keeps the briefs.
- `voice-script.md` – text for the voice-over. Recorded: 20 lines and 12 words in Vibi, voice “Oliver V - Natural, Polished” (young British, eleven_v4, speed 0.75: this voice is very quick by nature), one take per verse.
- `voice/takes/` – the original takes with word times; `python3 voice/takes/cut.py` cuts them into `voice/L01…L20`, `W01…W12` (about 3 words a second, as recorded, never stretched) and writes `timings.json`; then `node build.mjs`.
