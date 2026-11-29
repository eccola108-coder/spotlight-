# motion-kit — reusable resources for 2D motion-graphics lesson decks

Everything a new animated English deck needs, saved once so the next project starts from here instead of from zero.
Pure 2D: SVG, Canvas 2D, CSS and the Web Animations API. No three.js, no WebGL, no build step, no dependencies.

Used by: [`reflexive-pronouns/`](../reflexive-pronouns/) (the panda and cockatiel decks it grew out of share the same engine).

## What's inside

| folder | what |
|---|---|
| `engine/` | the deck engine: `deck.css` (design system, 13 themes, patterns, lesson kit styles, chrome), `deck.js` (1920×1080 stage, navigation, chrome, ambient motion), `motion.js` (spring easing, kinetic type splitter, entrances, stroke drawing, counters), `transitions.js` (feathers · iris · wave · shutter · zoom), `scene-kit.js` (timers, leader lines, 2D flip cards, confetti, splines), `lesson-kit.js` (vocabulary cards, quiz, word-order builder), `sfx.js` (synthesised UI sounds + English text-to-speech) |
| `characters/panda/` | `panda-rig.js` — **chubby-panda v1.1**, a rigged, procedurally animated SVG panda (custom element) |
| `characters/cockatiel/` | `cockatiel-rig.js` — **chubby-cockatiel v1.1**, a rigged, procedurally animated SVG cockatiel (custom element) |
| `characters/*/export/` | 75 static poses as SVG (every look × 5 moods) + a PNG per look, and `_preview.png` contact sheets |
| `characters/playground.html` | try every look, mood and action of both characters in the browser |
| `fonts/` | Fraunces + Manrope variable fonts (woff2, Latin) and `fonts.css` |
| `tools/` | `check_deck.js` (QA screenshots, contact sheet, errors, edge warnings, transition frames), `build_offline.mjs` (single-file offline HTML), `export_characters.js` (re-export the poses) |

## The characters

Both are custom elements. Drop the script in and write a tag:

```html
<script src="motion-kit/characters/panda/panda-rig.js"></script>
<chubby-panda morph="teacher" mood="happy" mirror track></chubby-panda>

<script src="motion-kit/characters/cockatiel/cockatiel-rig.js"></script>
<chubby-cockatiel morph="lutino" bow perch="none" mood="happy"></chubby-cockatiel>
```

**chubby-panda** — looks: `normal · qinling · winter · party · teacher` (new: round glasses + bow tie) ·
props: `bamboo` or `mirror` (new: a hand mirror; the panda admires itself now and then) · perch: `none · ground · bare`.

**chubby-cockatiel** — looks: `normal · lutino · pearl · pied · cinnamon · whiteface · albino` ·
`bow` (new: pink ribbon at the crest, handy to show *she*) · perch: `branch` (default) or `none`.

Shared API: moods `calm happy alert curious angry sleepy love singing` · `setMood(m)` `setMorph(name, ms)` `chirp()`
`bob(s)` `dance(s)` `wave()` `hop()` `shake()` `heartWings(s)` `emit('heart'|'sparkle'|'note'|'z', n)` `lookAt(x, y)`
`highlight(part)` `setAudioLevel(0..1)` · panda also `munch()` `roll()` `admire()` · cockatiel also `flap()` `grind()` `hiss()` ·
`toSVG()` and `toPNG(width)` export the current pose. Attribute `track` makes the head follow the pointer; `idle="low|none"` calms it.

Static builders for Node or a page: `PandaArt.build({ palette: 'teacher', perch: 'bare' })`, `CockatielArt.build({...})`.

## Start a new deck

1. Make a folder next to this one, e.g. `my-topic/`, with `index.html`, `slides.css`, `scenes.js` (copy `reflexive-pronouns/` as a template: it shows every pattern).
2. Link `../motion-kit/fonts/fonts.css`, `../motion-kit/engine/deck.css`, the rigs and engine scripts in the same order as `reflexive-pronouns/index.html`.
3. Each slide is a `<section class="slide" data-theme=… data-transition=…>`; entrances are `data-in="chars|words|up|left|right|pop|drop|tilt|blur|fade"` with `data-d` delays; per-slide motion lives in `Scenes['slide-id'] = { init, enter, leave, frame }`.
4. `window.DeckConfig = { mark, favicon, flurry: { shapes: ['feather','leaf','star'], colors: [...] } }` sets the brand mark and the feathers-transition flurry.
5. QA: `node motion-kit/tools/check_deck.js my-topic` → `my-topic/qa/contact.png`. Ship: `node motion-kit/tools/build_offline.mjs my-topic`.

## Credits

Art, rigs and engine were made for this project and are free to reuse in your own projects.
Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) and [Manrope](https://github.com/sharanda/manrope), SIL Open Font License 1.1.
