# The Dodo: a 2D motion-graphics English lesson (Spotlight · Animal world)

A 13-slide interactive lesson for the iPad. It is pure 2D SVG, with no three.js and no libraries.
**Open `The_Dodo_offline.html`**: it is one file that works offline (fonts, art, rig, audio and code inlined).

| # | slide | interaction |
|---|---|---|
| 1 | Hello, Dodo | Dodo waddles in, waves and says hello |
| 2 | True or false? | 4 statements, score dots, Dodo reacts |
| 3 | Island words | 6 picture cards with a 2D flip and spoken words (island, beach, forest, nest, egg, fruit) |
| 4 | The dodo’s body | tap a label: the rig moves that part (head, eyes, beak, wings, tail, legs) |
| 5 | Home: Mauritius | map with an animated pin; zoom in to find a tiny dodo |
| 6 | What did dodos eat? | feed the dodo: fruit, seeds and nuts fly into the beak; pizza, ice cream and burger are refused |
| 7 | Could dodos…? | sort 6 verbs into *could / couldn’t*; Dodo acts each one out |
| 8 | From egg to dodo | life cycle, revealed in order |
| 9 | What happened? | 3 story panels (1598 ships, rats and pigs, about 1690) and a gentle “today we protect animals” ending |
| 10 | Grammar | was / were · could / couldn’t gap-fill |
| 11 | Quick quiz | 5 questions |
| 12 | Build the word | D-O-D-O from letter tiles; **Elliot (ElevenLabs) says “Dodo!”** with real lip sync |
| 13 | Well done! | stars from first-try score, egg hatches, dodos dance |

Open any slide directly with `?s=7`.

## Files (reusable)
| file | what |
|---|---|
| `dodo.js` | `<chubby-dodo>` rig: springs, 8 moods, 4 colour morphs, blinks, look-at, follow-through, actions (`hop wave dance cheer shake nod think walk flap poke munch highlight(part)`), `talk(sec)`, `setAudioLevel(v)` for lip sync, particles |
| `art.js` | SVG art library: words, food, verbs, story panels, Indian Ocean map, nest and cracking egg |
| `engine.js` | stage scaling, iPad guards, synth SFX, browser TTS, parallax island world, confetti, 5 transitions (leaves, blob, wave, bubbles, stripes), entrance choreography, deck and chrome, `playVoice()` with analyser lip sync, `flyTo / bubble` helpers |
| `lesson.js` | the 13 scenes |
| `style.css` | design tokens and components (sticker cards, chips, tiles, baskets, panels) |
| `audio/` | ElevenLabs clips (see below) |
| `build-offline.mjs` | `node build-offline.mjs` rebuilds `The_Dodo_offline.html` |

## Voice clips (generated once, reuse; don't regenerate)
| key | text | voice | model | file |
|---|---|---|---|---|
| `dodo` | “Dodo!” | Elliot – Light & Professional (`8gNL8wXI7PQOc82yBLOg`) | eleven_multilingual_v2 | `audio/dodo_elliot.mp3` (+ `.js` base64 wrapper) |

Other spoken words use the device’s built-in English voice.
