# Reflexive pronouns — animated lesson deck (Spotlight, Module 4)

An 11-slide motion-graphics lesson with **Bao the panda** and the cockatiels **Chris** (grey, "he") and **Kiki**
(lutino with a bow, "she"). Level: A2 (Spotlight 4–6); Russian hints for the -ся traps.

**To present:** open `Reflexive_Pronouns_offline.html` (one file, works offline: iPad Files app, USB stick, e-mail).
←/→, swipe or the round buttons to move; `F` full screen; 1–9 jump to a slide; tap a character and it reacts.
No voice-over: the deck never talks (only short click sounds for taps and right/wrong answers).

| # | slide | what moves |
|---|-------|-----------|
| 1 | Reflexive pronouns | Bao and his reflection do the same things; Kiki on the mirror |
| 2 | Same person? Use -self! | an arrow goes to *someone else* vs. comes back to *the same bird* |
| 3 | The -self family | rows slide in, *self* drops onto each word, self → selves morphs |
| 4 | How is it built? | my + self glue together; *hisself / theirselves / ourselfs* get crossed out |
| 5 | Look in the mirror | four example pictures |
| 6 | Bao's morning | Bao walks the timeline: woke up / washed / dressed — but *dried himself* |
| 7 | -ся traps | flip cards: does English need -self? |
| 8 | Quick quiz | 7 questions with feedback |
| 9 | Build the sentence | 3 word-order sentences |
| 10 | Useful phrases | Help yourself! Enjoy yourselves! Take care of yourself! I did it by myself! |
| 11 | Well done! | recap, word chips, confetti |

## What changed in v2 (quality + speed)

* **New characters.** Bao, Chris and Kiki are redrawn: glossy eyes with highlights, soft gradients, paw pads,
  a fuller cockatiel crest, wing bars and a real branch (tail behind it).
* **No lag on iPad.** The characters are now *layered cut-outs* (`js/characters/rig-core.js`): every moving part is
  its own small GPU layer and animation only changes `transform`/`opacity`, so nothing is repainted while they
  breathe, blink, wave or hop. Before, each mascot was one big SVG repainted every frame.
  Measured in Chrome (steady state per slide): raster work fell from 170–420 ms/s to 0–40 ms/s, script from
  30–200 ms/s to ~20 ms/s.
* Transitions no longer animate `filter: blur/brightness` or giant per-frame polygons (the *wave* is now a
  transform-only liquid curtain); slide backgrounds are 13× smaller layers; fewer ambient particles; twinkling
  stars and moving arrow dots are compositor-only; picture micro-animations run only for a moment after a card is tapped.
* Layout fixes: arrows no longer cross the birds, the start-up hint no longer covers the hero, bigger avatars,
  the hero floor reaches the screen edge on 4:3 iPads, Cyrillic Manrope embedded for the Russian hints.

## Files

```
index.html               slides (open with a local server or directly in a browser)
css/engine.css           design system: themes, type, cards, lesson kit, chrome
css/slides.css           positions and one-off looks for this deck
fonts/fonts.css          Fraunces + Manrope (Latin + Cyrillic) as data URIs
js/characters/rig-core.js  layered puppet engine (shared ticker, springs, particles, static export)
js/characters/panda.js     <chubby-panda>  morph normal|teacher|party|qinling, mirror, track
js/characters/cockatiel.js <chubby-cockatiel> morph normal|lutino, bow, perch branch|none
js/art.js                pictures (avatars, examples, timeline badges) built from the same characters
js/scenes.js             per-slide motion and interactivity
js/engine/*.js           deck controller, transitions, entrances, lesson kit, sounds
tools/build_offline.mjs  node tools/build_offline.mjs  → Reflexive_Pronouns_offline.html
```

Mascot API: `setMood('happy'|'calm'|'alert'|'curious'|'sleepy'|'love'|'singing'|'angry')`, `chirp()`, `bob()`,
`dance()`, `heartWings()`, `wave()`, `hop()`, `shake()`, `flap()`, `admire()` (panda with mirror), `grind()`,
`emit('heart'|'sparkle'|'note'|'star'|'z'|'feather'|'puff', n)`, `lookAt(x, y)`, `toSVG()`, `toPNG(width)`.
Static pictures: `PandaArt.build({ morph, eyes, viewBox })`, `CockatielArt.build({ morph, bow, eyes })`.

Fonts: Fraunces and Manrope, SIL Open Font License 1.1 (via @fontsource-variable).
