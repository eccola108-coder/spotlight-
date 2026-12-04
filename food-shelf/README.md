# On the shelf! — 2D motion deck (Spotlight, *Fun at school*, ex. 3)

*What kind of food: dairy, meat, fruit or vegetable? Read and say.*
Pure 2D (SVG + CSS + Canvas), no 3D, no libraries. Voice: **ElevenLabs "Elliot – Light & Professional"** (`8gNL8wXI7PQOc82yBLOg`, model `eleven_v4`).

**Open on the iPad:** `On_The_Shelf_offline.html` — one file (~0.9 MB), works from Files/Safari without internet.

## Slides
| # | slide | what happens |
|---|---|---|
| 1 | **Title** | striped shop awning ripples, kinetic title, 12 characters fall onto a 3-shelf unit (numbered price tags 1–12 like the book). Tap any food → it jumps and says its name |
| 2 | **Four kinds of food** | four hanging shop signs on a rail (real pendulum physics). New examples (milk glass, sausage, apple, broccoli) so the exercise isn't given away. Tap → swings + Elliot says the word |
| 3 | **Read and say** (the exercise) | filmstrip 1–12, the food drops onto a spotlit podium and says its name (lip-synced). Pupils choose dairy/meat/fruit/vegetable → the label flies into `1 yogurt – dairy`, character cheers, confetti. Wrong → shake, sad face, "Oops! Try again." Arrow → next food |
| 4 | **Put it on the shelf!** | drag & drop the 12 foods from a conveyor belt into four shop bays, score /12, restart button, "Super!" finale with everyone dancing |
| 5 | **Well done!** | rotating sunburst, summary table by category (tap a word to hear it), dance + confetti rain |

Transitions alternate between a **striped shop-shutter** and a **colour-ring iris**, each with a mascot popping in the middle.
Controls: arrows (or keyboard ← →), dots, sound on/off. Pinch-zoom, double-tap, long-press menus are disabled for the iPad.

## Reusable resources
| path | what |
|---|---|
| `art/food-art.js` | **12 rigged kawaii food characters** + 4 category icons, as SVG generators. `FoodArt.svg('mango')`, `FoodArt.icon('fruit')`, `FoodArt.FOODS`, `FoodArt.CATS` |
| `art/rig.js` | **2D rig runtime**: springs, squash & stretch, jump physics, blinking, eye look-at, secondary motion (leaves/stems/cherries), lip-sync from an envelope, expressions |
| `art/svg/*.svg` | every character and icon as a static SVG (for Keynote, Canva, worksheets) |
| `audio/*.mp3` | Elliot voice clips: 12 foods, 4 categories, "Oops! Try again." |
| `audio/audio-data.js` | the same clips base64 + 50 fps mouth envelopes (generated) |
| `fonts/` | Baloo 2 + Nunito (OFL) |

### Rig API
```js
const c = document.createElement('div'); c.innerHTML = FoodArt.svg('carrot');
const r = new Rig(c.firstElementChild);       // then call r.update(dt) every frame (or Rig.tickAll(dt))
r.jump(1); r.wave(1.5); r.cheer(); r.shake(); r.bow(); r.dance(true);
r.express('joy' | 'smile' | 'sad' | 'o', seconds);
r.lookAt(x, y);                // -1..1, null = idle glances
r.drop(600);                   // fall in from above, r.onLand(speed) on impact
r.talk(FOOD_AUDIO.carrot.env)  // lip-sync
```
Rig contract for new art (see header of `food-art.js`): `data-rig="root|body|armL|armR|sway|swing|shadow"`, `data-pivot`, a `data-face` group with `eye/look/joy/brows` and mouth shapes `data-m="smile|open|sad|o"`.

## Rebuild
```
python3 tools/build-audio.py   # after adding/replacing mp3s in audio/
node tools/build.mjs           # offline single file + art/svg export
```
