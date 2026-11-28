# Pandas: an animated English lesson (Spotlight 5)

A 12-slide 2D motion-graphics lesson about giant pandas for a 5th-grade class (Spotlight 5, A1–A2), built in the style of the
cockatiel deck. A hand-drawn, rigged **chubby panda** lives on every slide. The deck includes 8 key words with pictures you
can tap to hear, a map, a labelled body diagram, a 24-hour food clock, a life-cycle timeline, a Present Simple grammar animation
and a 5-question quiz.

**Lesson aim:** students can name 8 panda words, say where pandas live and what they eat, and use Present Simple
with *he / she / it* (*A panda eats bamboo.*).

## Slides
| # | slide | what moves / what students do |
|---|---|---|
| 1 | **Pandas** (title) | The panda drops onto the meadow holding bamboo, waves and munches. Misty mountains, swaying bamboo, rotating ring text. |
| 2 | **True or false?** (warm-up) | Students guess first, then tap each card: it flips to *True!* / *False!* and the panda nods (hearts) or shakes its head. Sentence frame: *I think it’s true / false.* |
| 3 | **The panda’s home** (key words 1) | **mountain, forest, bamboo, cave**: tap to hear (British voice). A tour lifts each card and lights the same word in the sentence below. |
| 4 | **Little cub, big paws** (key words 2) | **cub, paw, fur, climb**: same as above. |
| 5 | **High in the mountains** (map) | China’s outline draws itself, rivers flow in, the panda range blooms, and a mini panda drops in beside “Pandas live here!”. |
| 6 | **Black, white and fluffy** (body) | Leader lines draw to ears, eye patches, paws, teeth, fur and tail. Each part glows on the panda in turn (hover or tap a label to choose one). |
| 7 | **What do pandas eat?** | A 24-hour clock goes round; six green “meals” fill in while the counter climbs to about 12 hours and the panda munches. 99 % bamboo, 12–38 kg a day. |
| 8 | **What do pandas do?** | Looping cards: they climb trees, they can swim, cubs roll and play, they sleep a lot. Pair work: *Can you climb trees? Yes, I can. / No, I can’t.* |
| 9 | **From cub to giant** (life cycle) | A path draws through 6 stages: newborn (as heavy as an apple, shown on a balance scale), black and white, eyes open, first bamboo, “Bye, mum!”, adult. |
| 10 | **A panda eats bamboo** (grammar) | Colour-coded pattern *A panda / It + verb + s*; an “s” token jumps from **Panda*s*** to **eat*s***. Examples: *It lives / climbs / sleeps…* |
| 11 | **Quick quiz** | 5 questions (facts + grammar) with instant right/wrong colours, a short “why”, sounds and panda reactions; score screen and *Play again*. |
| 12 | **Well done!** (recap) | *Now I can…* checklist, tap-to-hear word chips, a speaking frame (*My favourite panda fact is …*), and a party panda dancing in leaf confetti. |

## How to open and present
- **Easiest:** open `Pandas_offline.html`. It is one file with everything inside, fonts included, so it works with no internet:
  from the iPad Files app, a USB stick or an email attachment. Use Safari or Chrome.
- `index.html` is the editable version. It needs the whole folder next to it and loads the fonts from Google Fonts when online.
- **Controls:** ← / → (or space), swipe, the arrows and progress bar at the bottom, number keys 1–9, **F** = fullscreen.
  Tap the panda on any slide: it reacts.
- Sounds and the British voice start after the first tap (browser rule). The voice uses the device’s English (UK) voice
  when it has one. Turn the volume up.
- The quiz and the true/false cards reset when you leave the slide, so you can show them again to another class.

## Facts used (checked; numbers are approximate ranges)
- Wild giant pandas live only in China, in cool, wet mountain forests (Sichuan, Shaanxi and Gansu). About 1,800–1,900 live in the wild.
- Bamboo is about 99 % of their food. They eat about 12–38 kg a day and spend about 10–16 hours a day eating (the deck says “about 12”).
- Newborn cubs weigh about 100–200 g (“as heavy as an apple”). Black and white fur shows in the first weeks. The eyes open at about 6–8 weeks.
  Cubs start eating bamboo at about 6 months and leave their mother at about 1½–2 years. Pandas live about 20 years in the wild.
- Pandas are bears. They climb trees well, can swim, and have a short white tail and an extra “thumb” (a long wrist bone) for holding bamboo.
- The map is simplified and drawn from real coordinates. The panda range covers the Minshan, Qionglai, Xiangling, Liangshan and Qinling mountains.

## The mascot: `<chubby-panda>`
`mascot/mascot-rig.js` is a dependency-free custom element (pure SVG + JS). Try every option in `mascot/playground.html`.
```html
<script src="mascot/mascot-rig.js"></script>
<chubby-panda morph="normal" mood="happy" perch="none" bamboo track></chubby-panda>
```
- **Attributes:** `morph` normal · qinling · winter · party · `mood` calm · happy · alert · curious · angry · sleepy · love · singing ·
  `perch` none (shadow) · ground (grassy hill) · bare · `bamboo` (holds and nibbles a bamboo stalk) · `track` (follows the pointer) ·
  `idle` full · low · none · `paused`
- **Actions:** `chirp() munch() roll() wave() bob() dance() heartWings()` (alias `cheer`) `flap() hop() shake() grind()` (alias `chew`) `hiss() poke()`
- **Other:** `setMood(m)`, `setMorph(name, ms)`, `lookAt(x, y)`, `highlight(part)` (ear, patch, eye, nose, mouth, cheek, fur, paw, leg, tail),
  `emit('heart'|'leaf'|'sparkle'|'note'|'z'|'puff', n)`, `setAudioLevel(0..1)`, `toSVG()`, `toPNG(width)`, `step(dt)`
- **Static art in Node:** `require('./mascot/mascot-rig.js').build({ palette: 'qinling', perch: 'bare', viewBox: '60 56 380 380' })`

### Exported assets (`assets/panda/`)
- `svg/`: static SVG of each palette (normal, qinling, winter, party)
- `png/`: 1024 px transparent PNGs of each palette and each of the 8 moods
- `sprites/`: frame-exact sprite sheets + JSON for dance, bob, flap, chirp, wave and hop
- `sheet.png`: contact sheet of all of the above

Use them in worksheets, flashcards, stickers or games.

## Files
| path | what |
|---|---|
| `index.html` | the slides |
| `slides.css` | deck themes (`mist`, `bamboo`, `jade`) and slide layouts |
| `scenes.js` | per-slide motion: map, leader lines, food clock, life path, grammar token, finale |
| `art.js` | all hand-drawn illustrations (8 vocabulary pictures, life-cycle badges, swimming panda) |
| `mascot/` | the rig + playground |
| `engine/` | the shared motion-deck engine. One change: the `feathers` transition and the ambient layer use **bamboo leaves** instead of feathers |
| `tools/` | `check_deck.js` (QA), `build_offline.mjs`, `export_mascot.js` |
| `qa/` | screenshots, contact sheet and report from the last QA run |

### Rebuild
```bash
node tools/check_deck.js . --fps                                   # QA screenshots + layout warnings + frame times
npm i --prefix <cache> @fontsource-variable/fraunces @fontsource-variable/manrope
node tools/build_offline.mjs . --fonts <cache>/node_modules        # → Pandas_offline.html
node tools/export_mascot.js --rig mascot/mascot-rig.js --tag chubby-panda --global PandaArt --out assets/panda
```

## Credits
Illustrations, mascot and rig: hand-built SVG for this deck, free to reuse. Fonts: **Fraunces** (Undercase Type) and **Manrope**
(Mikhail Sharanda), both under the SIL Open Font License. 2D only (SVG, CSS, Canvas 2D, Web Animations), no 3D, no frameworks.
