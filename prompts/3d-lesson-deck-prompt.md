# BRIEF

- **Exercise** (paste the text or attach a photo of the page):
- **Book, module, exercise number:**
- **Pupils** (age, level):
- **Ideas for the setting or main picture** (leave empty and you choose):
- **Extras** (leave empty for none; for example a timer, a laser pointer, a chapter menu):

---

# TASK

Build one interactive 3D lesson presentation from the exercise in the brief. The exercise can be anything: a reading text, vocabulary, grammar, a dialogue, a song, a gap-fill or a speaking task. It is for an English teacher who shows it on a big screen or an iPad while the class reads aloud and answers. The result is a single HTML file that opens with no internet.

Aim for the feel of an expensive short film: one believable 3D world made for this exercise, with a few large words beside it. Pupils should understand the English from the picture. A normal slideshow with a 3D decoration does not meet this brief.

Invent the setting from the exercise itself. Do not fall back on a favourite theme or reuse a look from an earlier deck.

Make every decision yourself and keep going until the deck is finished and tested. Do not stop to ask me to approve a plan, a style or an image service. Make all the graphics yourself. Ask only if the exercise is missing or unreadable.

# STEP 1. IDEA AND STORYBOARD

**1. Name the goal.** In one line, say what pupils should be able to say or understand at the end.

**2. Choose one world.** Find a place where this English would really be used, and one main thing in it that the eye goes to: a person, an animal, an object, a vehicle, a building, a room. Prefer the idea in which the English *causes* something to happen. Think of three ideas, and take the one that explains the English best, not the prettiest one.

**3. Match the scenes to the type of exercise.**

| Exercise | One scene is | What the 3D world does |
|---|---|---|
| Reading text | one sentence or clause | shows exactly what the sentence says, then the questions at the end |
| Vocabulary | one word | brings the thing forward, large and turning, in the place where it belongs; a quick recall round at the end |
| Grammar rule | one contrast | shows two states of the same picture, so that changing the grammar visibly changes the world |
| Choose, fill the gap, match, put in order | one item | makes the sentence come true when the answer is right |
| Dialogue | one exchange | moves the situation forward as the speakers talk |
| Song or poem | one or two lines | acts out the line in time with the voice |
| Speaking or writing task | one prompt | sets up a situation with something to describe, then shows a model answer on request |

If the exercise mixes types, mix the scenes but keep one world.

**4. Write the storyboard** as a table in the chat: scene, exact words on screen, what the picture shows, what the pupil can do. Then carry on without waiting. These rows show the quality to aim for. Copy the way of thinking, not the topics.

| Type | Words on screen | Weak picture | Strong picture |
|---|---|---|---|
| Reading | In winter / the village is completely cut off. | A house with snow | Snow climbs over the road and the last lamp-lit window glows alone |
| Vocabulary | a kettle | A kettle turning in empty space | A kettle on a stove in a dim morning kitchen; tap it and it boils and whistles steam |
| Grammar | There **is** some milk. / There **isn't** any milk. | Two text cards | A fridge door opens on a full bottle; switch the sentence and the shelf is empty |
| Choose the word | You **must** / **can't** feed the lions. | A tick or a cross | The right word swings a warning sign into place on the cage |
| Dialogue | Excuse me, / is this the train to York? | Two heads with speech bubbles | A platform in the rain; with the answer, the train doors open |

**Text rules**

- Use the book's words exactly, including punctuation. Do not simplify, add facts or write extra sentences. Anything the exercise needs but does not give, such as an answer key, must be correct and natural British English.
- Follow the book's order for sentences, items and answer options.
- One idea per scene. Six to twelve scenes is normal.
- Give each scene one focus phrase, larger and in the accent colour: the opening phrase of a sentence, the new word, or the grammar being practised.

**Picture rules**

- Every picture must prove its words. If the words change, something visible must change.
- Keep the same world from the first scene to the last, and change it (light, weather, time, distance, what is in it) instead of cutting to a new slide. Leave it at most once, for example for a map or a close-up.
- Give each scene no more than one action, and make it reveal something the English is about: turn an object, open it, zoom in, switch between two states, replay a moment.

# STEP 2. THE LOOK

**Layout**

- Landscape: text in a left column about 41% of the width, centred vertically. The picture fills the whole screen, with its subject on the right.
- Portrait (width/height below 1.1): subject in the top half, text centred at about 68% of the height.
- Keep the 3D camera steady and shift the picture with `camera.setViewOffset` (about 22% of the width in landscape, 22% of the height in portrait), so that the text never hides the subject.
- Under the text side only, put a soft gradient in the scene's own background colour: about 85% opaque at the edge, 67% at a third of the width, clear at 62%. No white boxes behind the text.

**Type**

- One friendly, rounded, very readable font, such as Nunito 700 and 900, embedded, with Cyrillic.
- Title: `min(7.85vw, 14vh)`, weight 900, line height 1, letter spacing −0.05em.
- Main text: `clamp(1.5rem, min(3.38vw, 6.12vh), 5.2rem)`, weight 700, line height 1.24. The focus phrase is 1.35 times larger, weight 900. A single vocabulary word can be as large as the title.
- At 1280×800 the main text is at least 40px and nothing on screen is below 20px (on a phone, 20px and 14px). No pale grey text.
- After every scene change, language change and resize, measure the text. If it does not fit between the header and the footer, find the largest size that does. If that would push the main text under its minimum, split it over two scenes.

**Colour**

- Take the palette from the world you chose, and let its mood decide whether the deck is dark or light. Use four roles: background, text, one warm accent for the focus phrase and the main action, one cool accent for labels and progress.
- Dark world: white text. Light world: soft, dark ink such as `#3d3552`, never pure black.
- Colours are rich but slightly muted, never neon or toy-bright.

**Buttons**

- Slim and quiet, like an expensive keynote: 52px round buttons and pills, hairline border, translucent glass in the scene's colour, thin line icons. Press makes them shrink a little. No thick 3D edges.
- Answer options use large text on flat pills of the same style.

# STEP 3. THE 3D WORLD

Use Three.js with your own geometry, materials and GLSL shaders. This is where most of the work goes. A deck at this level has roughly 3,000 to 4,000 lines of its own code, so a few hundred lines means the picture is still a toy.

**The main subject.** First list what makes the real thing recognisable: proportions, outline, materials, how it moves. Then build it by kind:

- *Animal or plant:* a table of 20 to 30 cross-sections taken from real anatomy, interpolated smoothly and lofted into one mesh. Loft limbs, ears, leaves or fins separately and blend them in. Eyes need an eyelid rim, a coloured iris, a dark pupil, a bright reflection and an occasional blink.
- *Object, food or vehicle:* true proportions, softly bevelled edges, visible thickness, seams, handles and joints. Give each material its own roughness and shine, and give shiny things something to reflect.
- *Room, street or landscape:* clear depth, a strong light source, and signs that someone lives there. A few well-made things are better than many simple ones.
- *Person:* do not attempt a realistic face. Design one consistent stylised figure, such as a carved, felt or clay puppet, with a smooth body, real hands, simple expressive eyes and natural poses. Every person in the deck belongs to the same family.

For all of them:

- No visible basic spheres, boxes and cylinders. No flat vector characters, clip art or emoji as pictures.
- Add small imperfections in clusters: scratches, folds, crumbs, wear, uneven edges.
- Colour surfaces with several layers of noise, from large to very fine, fixed to the surface so that the pattern does not slide when the subject moves.
- Move things the way they move in life, with weight, a start and a finish.

**Light**

- A key light from the upper left front, a cooler rim light from behind that separates the subject from the background, and a soft fill.
- Add one light effect that belongs to the place, such as sun through blinds, leaf shadows, lamplight, firelight or moving water patterns. It must fall across the subject and its surroundings alike.
- Everything that stands on the ground has a soft contact shadow. Distant things fade into the background colour.

**Surroundings**

- Draw the background as a real place or sky with depth and movement of light, not a flat gradient.
- Fill three depths: something large and soft near the edge of the frame, the subject in the middle, small life far behind.
- Add quiet life that belongs there, such as dust in a sunbeam, steam, leaves, snow, birds or passing trains. Give each piece its own speed and phase so that nothing moves in step.
- Tapping an empty part of the world gives a small natural response.

**Movement between scenes**

- Store a pose (rotation, scale, position) and a state of the world for each scene. On a scene change, glide from the current state to the next in about 1.3 seconds with a cubic ease-out. Never cut or restart.
- New text fades up by 20px in 0.6 seconds.
- When pupils are working on a question or task, keep the background still and allow only the gentlest movement in the subject. The world comes alive again when the item is solved.

# STEP 4. EXERCISES AND ANSWERS

- **Choosing and filling gaps:** a right answer completes the sentence, colours it and plays the matching moment in the 3D world. A wrong answer gives a small shake and a red edge, with no message, and the pupil can try again. When the item is solved, the Next button gets a gentle ring.
- **Matching and ordering:** allow both dragging and tapping. Pieces are large and snap into place softly.
- **Open questions:** show the book's questions as a numbered list. Tapping one reveals a full-sentence answer under it and closes the previous one. The focus outline must not cover the answer. The class answers aloud first.
- **Vocabulary recall:** show the thing without the word, and reveal the word on tap.
- **At the end of a task:** one scene with all the completed sentences, for the class to read aloud.
- No scores, no timers unless the brief asks for one, and only a small celebration.

# STEP 5. CLASSROOM CONTROLS

Keep only these.

- **Header:** the topic's small logo and name on the left. On the right: full text, EN/RU, full screen.
- **Footer left:** scene number and a segmented progress line. Segments can be tapped to jump, with a 44px touch height.
- **Footer right:** play/pause (60px, in the soft warm accent), red pen, back, next. "Erase" appears only when there is something to erase.
- **By the text:** one pill for the scene's action, if it has one.

**Full text** opens a panel with the whole exercise at a comfortable reading size, A− and A+ buttons and a close button. The 3D pauses behind it.

**Language.** The deck always opens in English. The Russian translation is never visible until the EN/RU button is pressed. The button switches the text and all labels, but never the words being practised in a task.

**Red pen.** Writes red ink over everything. A finger writes only when the pen is on; an Apple Pencil always writes. Taps on buttons still work. Each scene keeps its own ink.

**Swipe.** A clear horizontal swipe changes the scene: at least 76px, twice as long as it is high, under about a second, not from the screen edge. It is off while the pen is on, and dragging something in the picture never changes the scene.

**Keyboard.** Arrows, Page Up, Page Down, Space, Home and End move between scenes.

**Protection from accidental touches.** This is essential on the iPad:

- While two or more fingers are down, ignore them all and drop any waiting tap.
- While the Pencil is on the glass or hovering, and for 500ms after, ignore fingers. When the Pencil lands, cancel any waiting finger tap or finger stroke.
- Never cancel a Pencil stroke because of fingers. Safari also reports the Pencil as a touch with `touchType: "stylus"`, so count only the other touches.
- Never decide that a touch is a palm from its size. On a real iPad that blocks ordinary finger taps.
- Act on finger lift, once, and swallow the late native click.
- Block pinch and double-tap zoom, long-press menus, text selection and page bounce. Only the full-text panel scrolls.

# STEP 6. VOICE AND SOUND

- Record a natural British voice, soft and clear, for the English in each scene. Give each speaker in a dialogue a different voice. Use the Vibi connector if you have it. Speak slowly, about two words a second, with a pause of 0.6 to 0.85 seconds between sentences. Embed the recordings in the file.
- Tapping a word says that word. Record words separately rather than cutting them out of the sentence.
- In a task, never let the voice give the answer away before the item is solved.
- One play/pause button starts and stops all speech. Changing the scene stops it.
- If you have no voice tool, use the device's `en-GB` voice at a rate of 0.8 and tell me you did.
- Effects are only soft, low water drops: sine tones that glide down for about 0.3 seconds, below 900Hz, quiet. A right answer gives two rising drops, a wrong one gives a lower one. No sound switch and no background noise.

# STEP 7. TECHNICAL RULES

- One HTML file with the library, fonts, shaders, voice and data inside it. No requests to the network. If you cannot embed Three.js, tell me straight away instead of linking to a CDN.
- Keep all the words, translations and answers in one data block at the top of the code, so that the text is easy to correct.
- Limit the pixel ratio to `min(1.7, devicePixelRatio, sqrt(2350000 / (width * height)))`. If 30 frames average more than 44ms each, lower the resolution by 20%, and repeat down to about half.
- Use instancing for repeated things. Build heavy parts the first time they are needed. Stop rendering when the tab is hidden or a panel is open.
- Use a seeded random generator so the world looks the same every time.
- Respect `prefers-reduced-motion`. Give every icon button a label, and show keyboard focus.
- If WebGL or JavaScript fails, show the full exercise as a clean readable page.

# STEP 8. WORK IN ROUNDS

Do not build everything at once and hand it over.

1. Build only the main subject in its world. Take screenshots from the front, from the side and very close. List what looks fake and fix it. Do this at least three times before you make any scenes.
2. Build all scenes with their text. Look at every scene and ask: would a pupil guess the words with the text covered? If not, change the picture.
3. Add the tasks, controls, pen, touch protection, voice and full-text panel.
4. Test the finished file with the network off:
   - Every scene in both languages at 1280×800, 1180×820, 820×1180 and 390×844. Look at the screenshots, not only at the code.
   - No text cut off, covered by the subject or below the minimum size.
   - Every right and every wrong answer.
   - One-finger tap, two fingers, palm before, during and after the Pencil, pinch, double tap, long press, drag and swipe.
   - Fast tapping on Next through the whole deck, then back.
   - No console errors.
   - Every word on screen compared with the book, and every answer checked again.

Fix what you find and test again.

**Reject your own work if** the subject looks assembled from basic shapes, the background is a plain gradient, the scenes all look the same, the picture would fit any other exercise equally well, everything bobs in step, text sits on top of the subject, or the colours are toy-bright.

# WHAT TO GIVE ME

The finished HTML file, then a short message: which scenes it has, what you tested, and anything you could not test or had to replace.
