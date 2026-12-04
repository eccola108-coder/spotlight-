# Where is it from? — food from around the world (Spotlight · Exercise 3 “Look, read and underline.”)

An animated 2D lesson for the iPad, built from the textbook exercise:
*Rice is from **China**/Russia · Fish and chips is from the UK/USA · Paella is from Italy/Spain · Sushi is from China/Japan.*
It uses only 2D graphics: SVG, Canvas 2D, CSS and the Web Animations API. There is no three.js, no WebGL and there are no libraries.

**Open `Where_Is_It_From_offline.html`.** It is one file that works offline: fonts, art, rigs, code and voice are inlined.
`index.html` is the editable version. To open a slide directly, use `?s=4`.

## Slides
| # | slide | what happens |
|---|---|---|
| 1 | **Title** | A 2D globe spins, the four food friends orbit it with depth, a paper plane flies a dotted route, flag bunting swings, and the pilot penguin waves. Tap the globe to spin it, or tap a food to hear its name. |
| 2 | **Countries** | 7 cloth-simulated waving flags on ticket cards. Tap a flag: a gust of wind, the letters hop, and Elliot says the country while the penguin lip-syncs. Hear them all for a fanfare. |
| 3 | **Food** | Rice, fish and chips, paella and sushi on a picnic table, with a chef penguin. Tap a food: it does its signature move and says its own name with lip sync. |
| 4 | **Example 1** | The penguin reads the instruction, the flag gets a hint ring, and a marker pen underlines **China** by itself. A passport stamp slams down with screen shake and confetti, then the sentence is read with karaoke word highlighting. |
| 5–7 | **Items 2–4** | The food says its name, then “Where is it from?” and both options. The pupil taps a word. Right answer: a marker underline, a stamp, a cheer, and the sentence read in sync. Wrong answer: a red scribble, a head shake, “Try again!”, and the flag is highlighted as a hint. **Listen** and **Hint** buttons are always available. |
| 8 | **Map game** | Drag each food onto the right flag pin of the world map. It flies along a dotted arc, lands, and its sentence is read. A wrong pin sends it back. |
| 9 | **Well done!** | A passport spread gets all four stamps, then confetti cannons go off and everyone dances. **Play again** resets everything. |

Transitions (`kit/deck-engine.js`): **stripes** (flag-coloured bars), **iris** (a stamp ring opening from the tap point), **page** (a passport page peeled away with a moving fold), **blob** (a jelly blob fill), and **plate** (the old slide spins away into a plate).
Controls: the ‹ › buttons, the numbered dots, arrow keys or swipe, sound on/off, and full screen. Pinch zoom, double-tap zoom and long-press menus are blocked for the iPad.

## Voice: ElevenLabs “Elliot – Light & Professional”
All 21 phrases were generated in **one take**, with breaks between them (voice `8gNL8wXI7PQOc82yBLOg`, `eleven_multilingual_v2`, 508 credits).
ElevenLabs returned a timestamp for every word, saved in `audio/clips.json` (and `audio/clips.js`). The deck plays each phrase as a slice of
`audio/elliot_take.mp3`. Word times drive the karaoke highlight, and a Web Audio analyser drives the lip sync. **Don’t regenerate it; reuse it.**
`tools/cut-voice.sh` cuts the take into one mp3 per phrase (`audio/clips/*.mp3`) for other projects.
If the mp3 is missing, the deck falls back to the device’s English voice.

Phrases: *Look, read and underline. · Where is it from? · China · Russia · the UK · the USA · Italy · Spain · Japan · Rice · Fish and chips · Paella · Sushi ·
Rice is from China. · Fish and chips is from the UK. · Paella is from Spain. · Sushi is from Japan. · Well done! · Try again! · Great job! · Food from around the world.*

## Reusable kit (`kit/`)
| file | what |
|---|---|
| `rig-core.js` | **RigCore**: the shared engine for chubby SVG rigs. It has springs, 9 moods, blinks, saccades, pointer tracking, additive timed actions (`hop jump wiggle dance cheer shake nod wave point talk`), particles (`heart sparkle star note steam crumb puff z grain`), `setAudioLevel` lip sync, a one-path mouth from frown to laugh, and `toSVG()`/`toPNG()` export. A new character only writes `markup()` + `pose()`. |
| `food-friends.js` | `<food-rice>` porcelain bowl with fluffy rice, chopsticks and steam · `<food-fish>` crispy battered fish with a wagging tail, chips that bob in a striped cone, and ketchup · `<food-paella>` pan with prawns that hop, mussels, lemon and sizzle · `<food-sushi>` salmon nigiri with a follow-through salmon “hairdo” and a maki buddy. Each has `signature()` and an optional `flag="cn"` pin flag that waves. |
| `penguin-rig.js` | `<chubby-penguin variant="pilot|chef|plain" passport>`: a host with a beak that lip-syncs, flippers, a scarf with secondary motion, goggles that drop down, `waddle() stamp() think() goggles()` |
| `flags.js` | **FlagKit**: 7 flags as SVG (cn ru uk us it es jp), `Waving` canvas cloth (slice warp, slope shading, gusts), `svgWaver` for flags inside SVG, and `stamp()` for rough-ink passport stamps |
| `world-map.js` | **WorldMap**: hand-tuned smoothed coastlines, a painted paper map, pin coordinates, and a spinning 2D `Globe` (column-warped texture and lighting) |
| `deck-engine.js` | 1920×1080 stage, navigation, 5 transitions, synthesised SFX, the `Voice` slice player (word callbacks + analyser), confetti/rings, kinetic type, iPad guards |
| `fonts.css` + `../fonts/` | Bricolage Grotesque 600/800 + Fredoka 500/600/700 (woff2, SIL OFL 1.1) |

```html
<script src="kit/rig-core.js"></script><script src="kit/flags.js"></script>
<script src="kit/food-friends.js"></script><script src="kit/penguin-rig.js"></script>
<food-paella flag="es" mood="happy" track></food-paella>
<chubby-penguin variant="chef" mood="excited"></chubby-penguin>
<script> document.querySelector('food-paella').signature(); </script>
```
`playground.html` lets you try every mood, action and variant, and see every waving flag.

## Exported art (`art/`)
- `characters/<name>/<name>-<mood>.svg|png`: 52 poses (4 foods with flags × 8 moods, foods without flags, penguin pilot × 8 moods, chef, plain). Transparent PNG at 600 px.
- `flags/flag-<code>.svg|png`, `stamps/stamp-<code>.svg|png`, `map/world-map-paper.png`, `_preview.png` (contact sheet).
- Re-export: `node tools/export-assets.js`.

## Tools
`node tools/build-offline.mjs` rebuilds the offline file · `node tools/qa.js <dir> [slides]` takes slide screenshots and reports console errors ·
`node tools/tx.js <dir>` captures frames in the middle of transitions · `node tools/export-assets.js` exports the art · `tools/cut-voice.sh` cuts the voice into per-phrase mp3s.

Art, rigs and code were made for this project and are free to reuse in your other projects.
