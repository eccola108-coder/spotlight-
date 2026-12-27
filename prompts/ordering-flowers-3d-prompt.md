ultracode

# Build "Ordering Flowers": an advanced 3D lesson presentation (Blender → Three.js)

I am an English teacher. Build one finished interactive 3D presentation in HTML with Three.js for the textbook exercise below. I show it on an iPad in landscape and the pupil works on it with a finger and an Apple Pencil. The photo of the page is attached; if you cannot see it, section 1 describes it fully.

"Advanced" is the whole point of this job. A simple scene with a few basic shapes, stock materials and one light is a failure, even if every button works. Judge your work against a high-quality product film or a modern game cinematic, not against other school presentations.

Work order, never skipped: **model in Blender → UV, texture and bake in Blender → export GLB → light, shade and animate in Three.js → look at it → fix it.**

Do not open or copy my earlier presentations. Invent this one from this brief.

---

## 1. The exercise

Spotlight, English in Use 5, "Ordering flowers", exercise 1:

> Look at the flowers in the pictures. What are their names in Russian? When do people offer flowers in Russia?

Five flowers, always in this book order:

| Label | British IPA | Russian (hidden at first) | How it looks on the page |
|---|---|---|---|
| carnations | /kɑːˈneɪʃnz/ | гвоздики | pink, frilly, with dark fern, in a slim white vase |
| sunflowers | /ˈsʌnflaʊəz/ | подсолнухи | golden, big dark centres, in a dark wicker basket with a handle |
| daisies | /ˈdeɪziz/ | маргаритки (ромашки) | a tied bunch, pink and mauve, long stems, white satin ribbon |
| roses | /ˈrəʊzɪz/ | розы | pale pink, one large open bloom with a leaf |
| tulips | /ˈtjuːlɪps/ | тюльпаны | red, goblet-shaped, barely open, broad green leaves |

Content rules:
- Only exercise 1. No shop dialogue, no exercise 2, no invented extra grammar.
- Labels stay plural, as in the book.
- The basket in the photo also contains gerberas. Model true sunflowers only.
- Use an odd number of blooms everywhere: 5 carnations, 3 sunflowers, 11 daisies, 5 roses, 3 tulips. In Russia an odd number is for happy occasions.
- Neither an English answer nor a Russian translation is visible before the pupil has tried.

---

## 2. The concept: "The Flower Shop Window"

One small, beautiful florist's shop, modelled as a single continuous place. There are no separate slides with separate backgrounds: the camera travels through the shop, and every step of the lesson is a new, carefully composed view of it.

**The place.** A warm plaster wall, a long worn oak worktable, a zinc bucket, a slim white porcelain vase, a dark wicker basket, kraft paper on a roll, spools of satin ribbon, scissors, paper tags on string. Behind the table is one tall window onto a small courtyard. The window is the main source of light and the main storyteller.

**Idea 1: a flower opens when its word is learned.** Every flower begins as a closed or half-closed bud. When the pupil gets the word, the petals really unfold, one after another. By the end the whole shop is in bloom, so the room itself is the progress display.

**Idea 2: the window changes with the occasion.** For "When do people offer flowers?" the same courtyard changes season, weather and hour behind the glass, and the light in the shop changes with it.

**Style.** Realistic materials with gently idealised shapes, like a fine still-life photograph. Muted, warm palette: cream plaster, honey oak, sage green, dusty pink, soft gold, and tulip red as the one strong accent. Not neon, not glossy plastic, not childish. No human characters anywhere. Nothing decorative that has no reason to be in a flower shop.

---

## 3. The lesson, view by view

**0. Cover.** Early morning, cool blue light, closed buds. Title "Ordering flowers". One tap: warm sunlight sweeps slowly across the table and the title settles into place. This is the most cinematic moment, about 5 seconds, and can be skipped with a tap.

**1. Look.** "Look at the flowers. What can you see?" All five on the worktable, composed after the book page. No labels. Tapping a flower brings the camera close; dragging turns that flower; tapping outside goes back.

**2. Meet the flowers.** Five close-ups in book order. Each flower gets its own composition, lens and light direction. The English word and its IPA are on a paper tag tied to the stem. Tap the word to hear it. The question is "What is it in Russian?": the pupil says it or writes it with the Pencil, then a tap turns the tag over in 3D and shows the Russian name. Then the flower opens.

**3. Name them.** The tags have come off and lie on the table in book order. The pupil drags each tag to its flower, or taps the tag and then the flower. Correct: the string ties itself around the stem. Wrong: the tag gently slides back.

**4. Flower detective.** Extreme macro views: a frilled petal edge, a spiral of seeds, a drop of water on a waxy red petal. "What flowers are these?" Five word buttons in book order. A correct answer pulls the camera back and reveals the whole flower. This view exists to show off the sculpting and the materials, so they must survive it. Mix the order of the views, never the order of the buttons.

**5. When do people offer flowers in Russia?** First only the question and an empty view, so the pupil can give their own ideas. Then six blank wooden tokens on the window sill. A tapped token changes the courtyard and the light, and the pupil says the sentence. A second tap shows the model sentence.

| Occasion | Courtyard and light | Model sentence |
|---|---|---|
| Women's Day | last snow, bright low March sun | People offer flowers to women on 8th March. |
| First day of school | first yellow birch leaves, clear morning | People offer flowers to teachers on 1st September. |
| Teachers' Day | soft overcast, wet stones, October | People offer flowers to teachers on Teachers' Day. |
| Birthday | green summer noon, a few muted balloons | People offer flowers to friends on their birthdays. |
| Wedding | golden hour, white ribbons on the gate | People offer flowers to the bride at weddings. |
| Concert | blue evening, warm theatre lamps | People offer flowers to the artists after a concert. |

Prepositions are the usual mistake here: **on** a day, **at** a wedding, **after** a concert; offer flowers **to** someone.

**6. Make a bouquet.** The pupil picks an occasion, then takes flowers from the table one at a time. The stems gather into a real spiral bouquet; kraft paper wraps around it and the ribbon ties. With an even number the ribbon will not tie, and a tag shows: "In Russia, we give an odd number of flowers on happy days: 1, 3, 5, 7…" The finished bouquet turns slowly once and the pupil makes a sentence, for example "I offer five tulips to my mum on 8th March." The sentence appears only after a tap, and it is built from the pupil's real choices, with a correct singular or plural.

**7. Your turn.** The whole shop in bloom at golden hour. The two questions from the book, large. The pupil answers alone. Tap to reveal a model answer: "In Russia, people offer flowers to women on 8th March and to teachers on 1st September. They also give flowers on birthdays and at weddings." End here quietly: no score, no quiz, no fireworks.

---

## 4. 3D models: made by you, in Blender

**Every model is your own work.** Do not download ready models. Use Blender or its Python module (`bpy`, on PyPI). Keep the build scripts in the project so that any model can be rebuilt.

Study real reference photos of each species before modelling. Build the flowers from botany, not from repeated flat ovals:

- **Carnation:** 35–50 crowded petals, each with a narrow claw and a deeply serrated, ruffled edge, in several layers; tubular green calyx; swollen nodes on the stem; narrow blue-green leaves in opposite pairs; dark fern beside it.
- **Sunflower:** disc of several hundred florets placed by the golden angle (137.5°), with three clear zones from the green centre to the pollen-dusted rim; two uneven rows of ray petals with lengthwise grooves, twists and a few folded ones; overlapping pointed bracts behind; thick hairy stem; rough heart-shaped leaves.
- **Daisy:** 11 heads that all differ in size, tilt, openness and tone from pale pink to mauve; slim petals with two shallow grooves and notched tips; domed yellow-green centre made of real small florets; long stems that cross naturally inside the ribbon.
- **Rose:** 30–45 petals in a true spiral, tight in the heart and rolled back at the outer edge; petals have thickness and slightly thinner, irregular rims; sepals, thorns, and serrated leaves in groups of five.
- **Tulip:** 6 thick, cupped petals in two rings of three with a soft central ridge; visible stamens and pistil when open; smooth waxy stem; broad folded leaves with parallel veins.

For all models:
- Every bloom of a species is individually varied. No visible copies, no perfect symmetry, no floating or intersecting petals.
- Petals and leaves have real thickness, curled rims and small natural flaws: a nick, a fold, a slightly dry tip.
- Props have bevelled edges, believable construction and signs of use. The wicker is really woven geometry, the ribbon has thickness and folds, the string is twisted.
- Make a high-poly version and a clean real-time version, and bake the detail between them.
- Prepare the blooming inside the asset: shape keys, or a pivot, axis and delay for each petal stored in vertex attributes and driven in the vertex shader. Petals must not cut through each other at any moment of the opening.
- The courtyard is modelled too, simpler but in the same style, with parts that switch by season.

---

## 5. Textures: ready ones are allowed, but properly adapted

Full PBR sets: base colour, normal, roughness, ambient occlusion, height where useful, plus thickness for petals, leaves and ribbon.

You may take CC0 textures from Poly Haven and ambientCG. These names existed when this brief was written; check each one and choose by looking at it:
- Wood: Poly Haven `oak_veneer_01`, `oak_wood_planks`, `natural_walnut_veneer`
- Plaster: Poly Haven `clay_plaster`, `white_plaster_02`; ambientCG `Plaster001`
- Wicker: ambientCG `Wicker010A` (classic basket weave, for the surface of the modelled strands)
- Kraft paper: ambientCG `Paper006` (smooth), `Paper005` (crumpled); both need recolouring
- Linen and satin: Poly Haven `rough_linen` (blue), `crepe_satin` (gold); both need recolouring
- Porcelain: ambientCG `Porcelain001`
- Leaf veins: ambientCG `LeafSet024` (serrated, close to rose), `LeafSet023` (heart-shaped, possible for sunflower)
- Soft window HDRI: Poly Haven `glasshouse_interior`

**A downloaded texture is raw material, never the final result.** For each one:
- match its real-world scale and keep texel density even across the scene;
- hide tiling; remove shadows that are baked into the colour;
- regrade it into the palette of this shop;
- rework roughness, because that is where realism comes from: worn table edges, finger-polished handles, dry and damp zones;
- add wear, dust and dirt from baked curvature and AO, where they would really appear;
- use OpenGL normal maps and pack AO, roughness and metalness together.

I found no ready petal materials, so **make the petals yourself**: fine branching veins, a colour gradient from base to rim, velvety micro-relief, darker folds, slightly translucent edges, unique variation for each petal. Leaf sets may serve as a source of vein detail, not as finished leaves.

Hero flowers must stay sharp in the macro views of step 4: use up to 2K maps plus a tiling detail normal. Props get 1K, the background 512.

---

## 6. Light, materials and camera in Three.js

Use a current Three.js release and WebGL 2, which is the safe choice for iPad Safari.

**Light**
- A soft interior HDRI (such as `glasshouse_interior`) for reflections and fill only, never as a visible background.
- A strong window key light with the shadow of the window frame falling across the table, sky fill, warm bounce from the wood, and a gentle rim light behind each hero flower.
- Static room light and occlusion baked in Cycles into lightmaps. Dynamic objects get filtered real-time shadows plus contact shadows, so nothing seems to float.
- For the changing window, blend complete light states smoothly over about 2 seconds: key, fill, environment, lightmaps and exposure together.
- Light, airy pictures with full colours. I have rejected scenes that were too dark, and then ones that were brightened until they were pale. Keep real contrast, clean whites and rich mid-tones.

**Materials**
- `MeshPhysicalMaterial` extended with your own shader code.
- Petals and leaves: light passing through from behind, driven by the thickness map and the light direction, a velvet sheen, separate colours for front and back.
- Tulip and leaves: a thin waxy clearcoat. Porcelain: clearcoat with soft reflections. Satin: anisotropic highlights. Zinc: true metal with uneven roughness. Water drops: refraction and a tiny bright caustic.

**Camera and finish**
- Real lens thinking: 35 mm for the shop, 85 mm for portraits, 100 mm macro for close-ups. Every view is composed, with a clear subject and calm space for the text.
- Moves are slow, on curves, with soft starts and stops, 1.2–2 seconds. No spinning, no shaking.
- AgX or ACES tone mapping, ambient occlusion, very restrained bloom, shallow depth of field in close-ups only, anti-aliasing. No heavy vignette, chromatic aberration or film grain.

**Movement.** While the pupil is working, the picture is still. Only the active flower may sway by a millimetre or two. Dust in the sunbeam belongs to the cover and the final view.

---

## 7. Interface and typography

- All text is large and dark (soft dark ink such as `#3d3552`), on calm, light surfaces: at least 34 px for reading text and 26 px for anything else on a 1600 px wide stage. No small or pale grey text.
- One refined, very readable font family with full IPA and Cyrillic support, embedded in the file.
- Tasks, buttons and long text are HTML above the 3D scene, so they stay perfectly sharp. Only short words live on the 3D tags, at high resolution.
- Text never covers a flower's bloom and never sits on a busy background.
- A slim bottom bar as in an expensive Keynote presentation: Back, Next, red pen, and an erase button that appears only when there is ink. Round 52 px buttons, thin icons, hairline border, soft shadow. No chunky 3D buttons, no hint line, no extra toggles.
- Progress at the top: eight small flower buds. Completed ones are open; the current one clearly glows brighter than the rest.

**Pencil and touch**
- The Apple Pencil always writes in red. A finger writes only when the red pen button is on. Ink belongs to its own view and is still there when I come back.
- Taps fire on finger lift. Ignore fingers while the Pencil is down and for 0.5 s after. If the Pencil lands, cancel a pending finger tap. Ignore gestures with two or more fingers.
- Never recognise a palm by the size of the contact area: on my iPad that blocked normal taps.
- Safari also reports the Pencil in touch events (`touchType: "stylus"`). Do not count it as a second finger, and never cancel a Pencil stroke because of a resting palm.
- Block page scroll, pinch and double-tap zoom, long-press menus and text selection.

**Sound**
- Voice only on demand: the word or sentence sounds when it is tapped, never by itself. Natural British English at normal speed, recorded through the Vibi connector with the voice "Annabella - Calm & Kind" (voice ID `zfq0mjESBX0oZFsBn17V`, model `eleven_v4`, speed 1.0). I have heard it and chosen it. Record from ordinary spelling, not IPA, and check every recording by transcribing it. If Vibi is not available, tell me; do not replace it with another voice or a robot voice.
- Effects are quiet, low, soft water drops. No music, no beeps.

---

## 8. Technical requirements

- The result is one HTML file that works offline on an iPad with no external requests: Three.js, models, textures, decoders, fonts and voice are all inside. Aim for no more than 15 MB.
- GLB with Meshopt or Draco compression, KTX2 textures.
- Budget for any one view: up to about 500,000 triangles and 150 draw calls. Use instancing and levels of detail.
- Target 60 fps on a recent iPad and never below 30. Limit the pixel ratio to 2 and lower the quality of effects automatically when frames become slow: first depth of field, then AO, then shadow resolution. The flowers themselves are never simplified visibly.
- Load behind a simple, elegant loading view and compile shaders before the first view, so the first camera move does not stutter.
- Render only when something changes, to save the battery.
- Works in landscape at 4:3 and 16:9 with nothing cut off. Respect the reduced-motion setting.
- No console errors. Free GPU memory that is no longer needed.

---

## 9. How to work

**Use subagents.** Low and medium effort for modelling, texturing and separate views; high effort and above only for difficult visual bugs. You remain the art director: one palette, one scale, one lighting setup, and nothing goes in that you have not looked at yourself.

1. **Plan.** Shot list, palette, asset list, shared scale and file structure. Keep it short.
2. **One flower first.** Take the rose all the way: model, bake, textures, GLB, final light in Three.js. Show me a Blender render, a browser screenshot and a macro screenshot, and wait for my "yes". This sets the quality for everything else.
3. **The other four flowers**, to the same standard, then the props, the shop and the courtyard.
4. **Assembly.** Views, camera, light states, interaction, Pencil, voice.
5. **Review.** Take screenshots of every view in every state at iPad size and look at each one critically. Fix, then look again. At least two full rounds.

**Do not deliver while any of these is true:**
- a flower could be mistaken for another species, or looks like plastic, paper or clay;
- petals intersect, float, repeat visibly or have hard polygon edges;
- something has no contact shadow, or the texture scale is wrong or tiling is visible;
- a view is too dark, washed out, or lit flatly;
- the browser version looks clearly poorer than the Blender render;
- text is small, pale, cut off, or covers the subject;
- an answer or translation is visible too early, or the options are not in book order;
- a tap is lost, or a palm triggers something.

Test touch and Pencil events in a real browser engine. If you can only test without a real graphics card, say so and report triangles, draw calls and memory instead of inventing a frame rate.

**Deliver:** the HTML file, the Blender scripts and sources, a list of the textures used with their licences, screenshots of all views, and a short, honest note in Russian about what was tested and what was not.

Talk to me in Russian. The lesson itself is in English, except for the Russian flower names and the interface buttons that need Russian.
