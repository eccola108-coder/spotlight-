---
name: english-motion-decks
description: Create premium 2D motion-graphics presentations in English as HTML decks, in the style of the cockatiel presentation - a new cute rigged SVG mascot drawn for the topic, kinetic typography, custom slide transitions, animated diagrams/maps/timelines, and for lessons tap-to-hear vocabulary cards, colour-coded grammar, quizzes and word-order practice. Delivers one offline HTML file plus reusable mascot assets. Use this whenever the user asks for a presentation, deck, slides or презентация about any topic in English, an animated, "advanced" or "beautiful" presentation, a lesson presentation with vocabulary, grammar or a quiz, or says "like the cockatiel presentation", even if they don't mention animation. Not for turning a photo of a textbook exercise into a classroom game (lesson-game-decks does that) and not for PowerPoint/.pptx files.
---

# English motion decks

Build a presentation that feels like a premium motion-graphics piece: a hand-drawn, rigged, chubby mascot that lives on
every slide, spring-based kinetic type, five hand-built transitions, and slides that *explain by moving* (lines that
draw, counters, gauges, maps with routes, timelines that grow). The reference is the cockatiel deck
(`assets/example/cockatiel/`), which the user rated "very good, perfect" after the fixes listed in
`references/design-system.md`.

The skill ships the whole engine, so you spend your effort on what is unique to each deck: the mascot, the
illustrations, the content and the motion ideas. Don't rebuild the engine; copy it with the scaffold script.

## What you deliver
- A deck folder (in a git repo: a new top-level folder named after the topic, kebab-case) with `index.html`,
  `slides.css`, `scenes.js`, `engine/`, `mascot/`, `tools/`, exported mascot assets and a short `README.md`.
- `<Title>_offline.html`: one self-contained file (fonts embedded) that opens from the iPad Files app, a USB stick or
  an email. Send it to the user (SendUserFile/present_files when available).
- If the deck lives in a git repo, commit and push to the working branch, so the resources are saved for reuse.

## Workflow

### 1 · Understand the request
Topic, audience and level (see `references/english-levels.md`), lesson vs topic vs both, length (default 10–13
slides for a topic, 8–12 for a lesson), must-have content. Don't interview the user for things you can decide; pick
sensible defaults and state them in your final summary. Ask only if the topic itself is unclear.

### 2 · Plan before building
Write down (for yourself) the slide list: for each slide its purpose, theme, transition, and **the one moving element
that explains something**. Use `references/scene-recipes.md` ("Choosing a narrative" + recipes). Decide the mascot
(what it is, 1–3 palettes, which perch/ground) and list the facts you will state; facts must be correct (ranges over
guesses).

### 3 · Scaffold
```bash
python3 <skill-dir>/scripts/scaffold.py <deck-dir> --title "Pandas" --subtitle "the gentle giants of China" --kicker "An English lesson"
```
This copies the engine, the template slides (one example of each pattern), a placeholder mascot (the cockatiel rig as
`mascot/mascot-rig.js`), the rig playground and the tools. Every template slide is an example to replace or delete.

### 4 · Mascot first
The mascot carries the deck, so draw and rig it before writing slides. Follow `references/character-rigging.md`:
adapt `mascot/mascot-rig.js` (keep the engine, replace art, palettes and the pose solver), render it, look at it
critically and iterate until it is genuinely cute and clean at 120px and at 600px, then test every mood and action.
Rename the tag (`chubby-panda`) everywhere, point `DeckConfig.mark/favicon` in `scenes.js` at the new builder, and put
it in the loader. Never ship the cockatiel as the mascot of a deck about something else.

### 5 · Slides
Write `index.html` sections, positions in `slides.css`, motion in `scenes.js`:
- Patterns and lesson components are in `engine/deck.css` and `engine/lesson-kit.js` (quiz, word order, vocabulary
  need no JavaScript). Kit recipes (`Kit.leaders`, `Kit.flip`, `Kit.confetti`, `Kit.smoothPath`) are in
  `engine/scene-kit.js`. For a recipe you haven't used yet, read its code in `assets/example/cockatiel/js/scenes.js`.
- Titles: plain words + one `<em>` accent word, `data-in="chars"`. Body text short; level-appropriate English.
- Every picture is drawn in the mascot's style (outline, gradients, highlight, blush): vocabulary art, timeline
  badges, diagrams. See `assets/example/cockatiel/js/illustrations.js` for the standard. Plain line icons are only for
  small UI chips.
- Vary themes and transitions slide to slide; aim `iris` at the focal point with `data-origin`. Give the `feathers`
  transition and the ambient particles a topic motif via `DeckConfig.flurry` (leaf, petal, snow, star, heart); the
  engine folder stays untouched so it can be updated later.

### 6 · QA loop (don't skip; the user notices every flaw)
```bash
node <deck-dir>/tools/check_deck.js <deck-dir> --fps            # screenshots, contact sheet, errors, layout warnings, frame times
node <deck-dir>/tools/check_deck.js <deck-dir> --slides 3 --transitions   # mid-transition frames for one slide
```
Open `qa/contact.png`, then each slide screenshot, and look hard: clipped or overlapping text, text under the mascot or
the chrome bars, empty-looking slides, low-quality art, anything that is not as good as the cockatiel deck. Fix every
console error and every real warning, then run again. For lesson slides, also click through the quiz and builder with
Playwright and check the right/wrong states. Two or three rounds is normal.

### 7 · Ship
```bash
npm i --prefix <cache-dir> @fontsource-variable/fraunces @fontsource-variable/manrope   # once; add other families you used
node <deck-dir>/tools/build_offline.mjs <deck-dir> --fonts <cache-dir>/node_modules
node <deck-dir>/tools/export_mascot.js --rig <deck-dir>/mascot/mascot-rig.js --tag chubby-x --global XArt --out <deck-dir>/assets/x
```
Write a short `README.md` in the deck (slide list, how to open and present, controls, mascot API, exported assets,
font credits). Commit and push if in a repo; send the offline file. In your summary, say what level you wrote for,
which facts are approximate, and how to present (←/→, swipe, F for fullscreen, tap the mascot).

## Non-negotiables
These come straight from the user's feedback on the cockatiel deck; `references/design-system.md` explains each.
- 2D only (SVG, Canvas 2D, CSS, Web Animations). No three.js/WebGL.
- No lag: no `backdrop-filter`, blend modes, animated full-screen layers, or filters on moving things.
- Kinetic titles never clip letters; keep the engine's splitter, no overflow masks.
- No low-quality art: all illustrations hand-drawn in the mascot's style; the logo is cut from the mascot.
- A mascot on a branch sits on a real branch (`perch="tree"`), with its tail behind the branch.
- No decorative noise (pulsing dots, random badges); every element earns its place.
- Text never collides with cards, chrome bars or the mascot (`check_deck.js` warns).

## Engine cheat-sheet
| what | how |
|---|---|
| slide | `<section class="slide" id="s-x" data-theme="mint" data-transition="iris" data-origin="x,y" data-title="Name">` + `<div class="slide__bg">` + 2–3 `.blob`s |
| entrances | `data-in="chars|words|up|left|right|pop|drop|tilt|blur|fade"`, `data-d` delay (s), `data-dur` (ms); `data-draw` on SVG strokes; `data-count="80"` |
| transitions | `feathers`, `iris`, `wave`, `shutter`, `zoom` |
| themes | `sun mint peach dusk outback lilac night blush fresh sky cream candy finale` (+ your own in `slides.css`) |
| navigation | `data-go="next|prev|N"` on any button; `Deck.go(i)`; keys ←/→/space/1–9/F |
| scenes | `Scenes['s-x'] = { init, enter, leave, frame(t, dt), resize }`; timers via `Kit.later/every(slide, …)` |
| mascot | `<chubby-x data-mascot mood track perch>`; `setMood`, `setMorph`, `chirp`, `bob`, `dance`, `hop`, `wave`, `shake`, `heartWings`, `emit('heart', 3)`, `lookAt`, `highlight`, `setAudioLevel`, `toSVG`, `toPNG` |
| lesson | `.vocab[data-say]`, `.quiz[data-quiz]`, `.builder[data-answer]`, `.pattern > .part`, `.example mark`; events `lesson:answer`, `lesson:done` |
| sound | `Sfx.speak(text)`, `Sfx.correct()`, `Sfx.wrong()`, `Sfx.pop()` |
| deck config | `window.DeckConfig = { mark, favicon, flurry, flurryColors }` in `scenes.js` |

## Files in this skill
| path | what |
|---|---|
| `scripts/scaffold.py` | create a deck folder from the template + engine |
| `scripts/check_deck.js` | QA: screenshots, contact sheet, errors, layout warnings, `--fps`, `--transitions` |
| `scripts/build_offline.mjs` | single-file offline build with embedded fonts |
| `scripts/export_mascot.js` | SVG/PNG/sprite-sheet export of a mascot |
| `assets/engine/` | `deck.css`, `deck.js`, `motion.js`, `transitions.js`, `scene-kit.js`, `lesson-kit.js`, `sfx.js` |
| `assets/template/` | starter `index.html`, `slides.css`, `scenes.js` (one example slide per pattern) |
| `assets/example/cockatiel/` | the full reference deck: `index.html`, `css/deck.css`, `js/scenes.js`, `js/illustrations.js`, `js/audio.js`, `rig/cockatiel-rig.js`, `rig/playground.html` |
| `references/design-system.md` | quality bar, layout, themes, type, motion, illustration style, performance, anti-patterns |
| `references/character-rigging.md` | designing and rigging a new mascot from the reference rig |
| `references/scene-recipes.md` | slide recipes (topic + lesson) with pointers to working code, narrative templates |
| `references/english-levels.md` | level bands, fact rules, lesson design, quiz writing |
