# Drawing and rigging a new mascot

Every deck gets its own mascot that fits the topic (a panda for pandas, a little chef for food, a robot for
technology, a snowflake for winter). It is the star: it greets, reacts to answers, dances at the end and becomes the
logo. Build it by **adapting the reference rig** `mascot/mascot-rig.js` (a copy of
`assets/example/cockatiel/rig/cockatiel-rig.js`), which already contains the whole engine: springs, shared ticker,
moods, actions, particles, pointer tracking, blink, breathing, colour variants, SVG/PNG export, perches, performance
caching. You mostly replace the **art** and remap the **pose solver**.

## Contents
1. Character design rules
2. The rig file, section by section (what to keep, what to change)
3. Mapping parts for non-bird characters
4. Workflow: draw → render → fix → rig → test
5. Pitfalls (all of these happened)

---

## 1. Character design rules
- **Chubby and cute**: big head (≈45–50% of height), round body, short limbs, large dark eyes with two white glints,
  blush, tiny mouth/beak. Front-facing (slight 3/4 via the face-shift trick) so both eyes read and the rig is symmetric.
- **Recognisable**: the 2–3 features people associate with the topic are exaggerated (cockatiel → crest + orange cheeks;
  panda → black eye patches + round ears; fox → big tail + white chest; chef → hat + moustache).
- **One style**: outline `#57546A`-ish (a darker tone of the palette for light characters, e.g. `#C9A04E` for a cream
  bird), stroke 4–4.5 at the 500×640 viewBox, radial-gradient shading on every big shape, a white shine ellipse on the
  head, soft contact shadow, chest/fur texture as faint repeated arcs.
- **Name** the custom element `chubby-<thing>` (`chubby-panda`) and the global `<Thing>Art` (`PandaArt`).
- **Palettes** are the natural variants: colour morphs for animals, outfits for people/objects (`normal`, `winter`,
  `party`…). At least one palette.

## 2. The rig file, section by section
| section | keep or change |
|---|---|
| header comment, attributes list | update names, moods, actions |
| `BASE` / `PALETTES` / `MORPH_INFO` | **change**: one key per colour token your art uses (body, bodyLight, bodyDark, face, line…) |
| geometry consts (`CREST`, `PIVOT`, `WING`, `BODY`…) | **change**: your shapes and pivot points |
| `perchMarkup()` (branch / tree / none / bare) | keep for animals that perch; for others make `ground`, `cloud`, `stool`… variants; keep `none` (shadow) and `bare` |
| `build(opts)` | **change the SVG**, keep the mechanics: `c(k)` colour → `var(--ck-k)` or literal, `u(name)` gradient URL with the instance id prefix, `data-rig="…"` on every moving group, `data-part="…"` on highlightable parts, `<g data-rig="fx">` last |
| `module.exports`, `EXPORT_VIEWBOX` | keep (set a viewBox that never crops ears/tail/particles) |
| helpers, `Spring`, `sa()` cache | keep |
| `MOODS` | keep the 8 names (calm, happy, alert, curious, angry, sleepy, love, singing) so lesson-kit and decks can call them; change values for your parts |
| `FX` particles | keep; add topic particles if useful (leaf, snowflake, star) |
| ticker, pointer, `reduceMotion` | keep |
| class: `_render` | update the list of `data-rig` names it looks up |
| `setMorph`, `_applyPal`, `setMood`, `_act`, export, particles, `poke`, `lookAt`, `highlight`, `step` | keep |
| actions (`chirp`, `bob`, `dance`, `heartWings`, `flap`, `hop`, `shake`, `grind`, `hiss`, `wave`) | keep the names; they only write generic channels (`headY`, `headRot`, `squash`, `lift`, `sway`, `wingL/R`, `beak`, `crest`, `puff`…) — rename methods only if a name would confuse (alias them instead: `bird.flap = bird.heartWings`) |
| `_update()` pose solver | **change the bottom half**: map channels onto your groups (below) |
| `customElements.define`, global Art object | rename |

The `_update()` solver order: action channels → look target (forced / pointer / idle saccades) → blink → mood
particles → springs → breathing → write transforms (`sa(el, 'transform', …)`). Keep everything up to "write
transforms"; rewrite the writes for your parts. Pivots: rotate limbs around their joint (`rotate(a px py)`), squash
the upper body around the feet (`translate(p) scale(sx sy) translate(-p)`), move face features by `turn` with
**parallax** (eyes ×19, cheeks ×16, nose/beak ×25, face mask ×13, head ×6) to fake a 3/4 turn.

## 3. Mapping parts for non-bird characters
| channel (cockatiel) | bird | mammal (panda, cat, fox) | person / chef | object / robot / snowman |
|---|---|---|---|---|
| `crest` angle + `crestSY` | crest feathers | ears (droop when sleepy, flat when angry, up when alert) | hair tuft / hat tilt | antenna, hat |
| `wingL/R` | wings | arms / paws | arms | arms / handles |
| `beak` open | beak | mouth (dark oval + tongue) | mouth | speaker grille / mouth |
| `lid` | angry eyelids | same | eyebrows (rotate) | visor |
| tail sway | tail | tail | scarf/apron end | cable, scarf |
| perch | branch / tree | ground shadow, bamboo, log | ground shadow, stool | ground shadow |
| particles | notes, hearts, feathers | hearts, leaves, Zzz | notes, stars, steam | sparks, bolts |
Keep the mood semantics: `alert` = ears/crest up + eyes wide; `angry` = flat + lids; `sleepy` = droop + eyes closed +
puff; `happy`/`love` = ^^ eyes + blush; `singing` = mouth follows `setAudioLevel()`.

## 4. Workflow
1. **Sketch the silhouette** in the 500×640 viewBox: head circle/ellipse, body egg, limbs, ears/crest, tail, feet. Feet
   tips near y≈550 so all perches/grounds line up with the template layouts.
2. **Draw with gradients and outline**, then render a still to check it, e.g.
   ```bash
   node -e "const a=require('./mascot/mascot-rig.js');require('fs').writeFileSync('qa/mascot.svg',a.build({palette:'normal',viewBox:a.EXPORT_VIEWBOX,width:600}))"
   ```
   and open `mascot/playground.html` in Playwright for a screenshot of every palette and mood (or run
   `node tools/export_mascot.js … --out qa/mascot` and look at `qa/mascot/sheet.png`).
   Look at it critically: is it cute at 120px and at 600px? Are features readable? Does every palette contrast with
   cream and dark backgrounds? Iterate 2–3 times; this is where quality is won.
3. **Rig**: set `data-rig` groups and pivots, update `_render` lookups, rewrite the transform writes, adapt moods.
4. **Test actions**: in the playground click every mood and action; screenshot mid-action (e.g. after `heartWings()`,
   `hop()`, `setMood('angry')`). Check limb rotation directions, that nothing detaches, and that blink, look-around and
   particles work.
5. **Brand**: point `DeckConfig.mark/favicon` in `scenes.js` to `YourArt.build({ perch: 'bare', viewBox: <head and
   shoulders> })`; put the mascot in the loader.
6. **Export** reusable assets at the end: `node tools/export_mascot.js --rig mascot/mascot-rig.js --tag chubby-x --global XArt --out assets/x`.

## 5. Pitfalls (all of these happened)
- **Limb rotation sign**: in SVG, positive `rotate()` is clockwise. For a limb hanging from a top pivot, the *left*
  limb swings outward with **positive** angles and the *right* with **negative**. (Heart-wings first crossed over the belly.)
- **Particles flash at (0,0)** for one frame unless you set their transform when you create them.
- **Eyelids visible at rest**: the lid shape must sit fully above the eye when `lid = 0`.
- **Tail in front of the branch**: draw tail → perch → feet → body, so the tail hangs *behind* the perch. A long branch
  belongs inside the rig (`perch="tree"`), not in a separate SVG behind the mascot.
- **Overflow**: the host box is 500:640; ears, crests, particles and long perches overflow (`overflow: visible`).
  Leave room above the mascot in layouts, and use the padded `EXPORT_VIEWBOX` for exports.
- **Gradient ids** must be prefixed per instance (`${id}-body`) or several mascots on one slide share colours.
- **Pale palettes vanish on cream**: give them a tinted outline colour.
- **Performance**: keep `sa()` caching and the half-rate update for small mascots (< 210px); never add CSS filters to
  parts that move every frame (except the short `highlight()` glow).
