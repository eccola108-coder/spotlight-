# BRIEF

- **Exercise** (paste the text or attach a photo of the page):
- **Book, module, exercise number:**
- **Pupils** (age, level):
- **Main 3D subject** (leave empty and you choose):
- **Extras** (leave empty for none; for example laser pointer, touch lock, chapter menu):

---

# TASK

Build one interactive 3D lesson deck from the exercise in the brief. It is for an English teacher who shows it on a big screen or an iPad while the class reads aloud and answers. The result is a single HTML file that opens with no internet.

Aim for the feel of a nature documentary: one believable 3D subject living in one continuous world, with a few large words beside it. Pupils should understand each sentence from the picture before they read it. A normal slideshow with a 3D decoration does not meet this brief.

Make every decision yourself and keep going until the deck is finished and tested. Do not stop to ask me to approve a plan, a style or an image service. Make all the graphics yourself in code. Ask only if the exercise text is missing or unreadable.

# STEP 1. STORYBOARD

Read the exercise and write a storyboard table in the chat: scene, exact words on screen, what the picture shows, what the pupil can do. Then carry on without waiting.

**Text**

- Use the book's words exactly, including its punctuation. Do not simplify, add facts or write extra sentences.
- Put one sentence or one clause in each scene, in the book's order. Five to eight scenes is normal.
- Split each sentence in two. The opening phrase is the lead (who, when or where) and is shown larger in the accent colour. The rest follows in white.

**Picture**

- Choose one main subject that can stay on screen through almost the whole deck.
- Each picture must prove its sentence. If the text says "cold", the light, the ground and the objects turn cold. If it says "babies", a baby appears.
- Change the world around the subject instead of cutting to a new slide. At most one scene may leave the subject, for example to show a globe, a map or a cross-section.
- Give each scene no more than one action, and make it reveal something the sentence is about: turn the subject, zoom in on a detail, replay a moment.

**Example of a good storyboard.** This is from a deck about grey whales. Copy the way of thinking, not the topic.

| # | Words (lead / rest) | Picture | Action |
|---|---|---|---|
| 1 | A Whale of a Time! / Read and answer the questions. | The whale very close, facing the title, sun rays from above | Start |
| 2 | Grey whales, / often called 'friendly whales', make the same amazing journey every year! | The whole whale from the side, alone | Drag to turn it |
| 3 | From April to November / the whales stay in the cold waters of the Arctic looking for food. | Blue light, ice overhead, dark gravel and kelp. The whale dips its head to the seabed, silt rises, tiny shrimps vanish into its mouth | A round lens zooms in on one shrimp |
| 4 | Then, from December to April / they go to the warmer waters of Mexico to have their babies! | Light turns green and gold, ice gone, pale rippled sand, a calf under its mother | Play: the calf rolls up to her |
| 5 | The Grey whale / travels more miles than any other mammal on earth. | A globe in space, the route glowing along the coast, a marker going there and back | Drag to turn the globe |
| 6 | They don't need / tickets, passports or suitcases… | Mother and calf rise together into the sunlight | None |
| 7 | Read and answer the questions. | The whale close again, dimmer and calmer | Tap a question to see its answer |

**If the exercise is not a reading text**

- *Dialogue:* one exchange per scene, in one place that changes with the conversation.
- *Vocabulary:* one object per scene, large, turning, in the place where it belongs.
- *Choose, match or fill the gap:* one item per scene. A right answer makes the thing happen in the 3D world. A wrong answer gives a small shake and a red edge, with no message. Keep options in the order the book lists them.
- *Grammar rule:* one scene in two states, so that changing the grammar visibly changes the picture.

# STEP 2. THE LOOK

**Layout**

- Landscape: text in a left column 41% of the width, centred vertically. The subject fills the right side and may reach slightly behind the column edge.
- Portrait (width/height below 1.1): subject in the top half, text centred at about 68% of the height.
- Keep the 3D camera still and shift the picture with `camera.setViewOffset` (about 22% of the width in landscape, 22% of the height in portrait), so the subject is never hidden under the text.
- Put a dark gradient under the text side only: about 85% opaque at the edge, 67% at a third of the width, clear at 62%. No white cards or boxes behind the text.

**Type**

- Nunito 700 and 900, embedded, with Cyrillic.
- Title: `min(7.85vw, 14vh)`, weight 900, line height 1, letter spacing −0.05em, second half in the accent colour.
- Reading text: `clamp(1.5rem, min(3.38vw, 6.12vh), 5.2rem)`, weight 700, line height 1.24. The lead phrase is 1.35 times larger, weight 900.
- At 1280×800 the reading text is at least 40px and nothing on screen is below 20px (on a phone, 20px and 14px). No pale grey text.
- After every slide change, language change and resize, measure the text. If it does not fit between the header and the footer, find the largest size that does. If that would push the reading text under its minimum, split the sentence over two scenes.

**Colour**

- Use four roles: a deep background, white text, one warm accent for lead phrases and the main action, one cool accent for labels and progress. The whale deck used `#001934`, white, `#ffda64` and `#87f4ef`. Choose your own set from the topic.
- Colours are rich but slightly muted, never neon. Each place in the story has its own light.

**Buttons**

- Slim and quiet, like an expensive keynote: 52px round buttons and pills, hairline border, translucent dark glass, thin line icons. Press makes them shrink a little. No thick 3D edges.

# STEP 3. THE 3D WORLD

Use Three.js with your own geometry and your own GLSL shaders. This is where most of the work goes. The whale deck has about 3,600 lines of its own code, so a few hundred lines means the subject is still a toy.

**Main subject**

- Build it as an organic form, never from visible spheres, boxes and cylinders. For a body, write a table of 20 to 30 cross-sections (position, centre height, half-height, half-width) taken from real anatomy, interpolate them smoothly, and loft a mesh with about 100 segments around it. Loft fins, legs, handles or leaves separately and blend them into the body.
- Add the small imperfections that make it real: folds, scars, barnacles, seams, wear, uneven edges, placed in clusters rather than evenly.
- Colour it in the shader with four or five layers of noise from large to very fine, sampled in the resting pose so that the pattern stays on the skin when it moves.
- Eyes need an eyelid rim, a coloured iris, a dark pupil, a bright reflection and an occasional blink. The eye is where the class will look.
- Move it the way the real thing moves. The whale swims with a wave that travels along the body and grows towards the tail, while each flipper moves on its own.
- If the topic needs people, do not build faces from simple shapes, and never use flat vector characters, clip art or emoji as pictures. Tell the story through places, objects and hands-on details, or use pictures you render or paint yourself in one consistent style.

**Light**

- A warm key light from the upper left front, a stronger cool rim light from behind, and a soft sky-and-ground fill. The rim light separates the subject from the background.
- Add the light that belongs to the place, such as moving water patterns, leaf shadows, window light or lamplight. It must fall across the subject and the ground alike.
- Fade distant things into the background colour.

**World**

- Draw the background with a full-screen shader, not a flat gradient. The whale's sea has a bright sun patch, a moving water surface, light shafts, darker depth and a little dithering against colour bands.
- Fill three depths: something large and soft near the edge of the frame, the subject in the middle, small life far behind.
- Add quiet life with instancing: about 80 small moving things in two or three loose groups, plus dust, bubbles, snow, seeds or whatever belongs there. Give each its own speed and phase so nothing moves in step.
- Tapping an empty part of the world gives a small natural response, such as a burst of 12 bubbles.

**Movement between scenes**

- Store a pose (rotation, scale, position) for each scene. On a scene change, glide from the current pose to the next in about 1.3 seconds with a cubic ease-out. Never cut or restart the subject.
- The new text fades up by 20px in 0.6 seconds.
- On question and task scenes, slow everything down: a still background, only gentle breathing or blinking from the subject. Pupils are working.

# STEP 4. CLASSROOM CONTROLS

Keep only these.

- **Header:** a small topic logo and name on the left. On the right: full text, EN/RU, full screen.
- **Footer left:** scene number and a segmented progress line. Segments can be tapped to jump, with a 44px touch height.
- **Footer right:** play/pause (60px, soft yellow), red pen, back, next. "Erase" appears only when there is something to erase.
- **By the text:** one pill for the scene's action, if it has one.

**Full text** opens a panel with the whole exercise at a comfortable reading size, A− and A+ buttons and a close button. The 3D pauses behind it.

**Language.** The deck always opens in English. The Russian translation is never visible until the EN/RU button is pressed. The button switches the text and all labels.

**Questions.** Show all the book's questions as a numbered list. Tapping one reveals a full-sentence answer under it in the accent colour and closes the previous one. The focus outline must not cover the answer. The class answers aloud first, so there is no score.

**Red pen.** Writes red ink over everything. A finger writes only when the pen is on; an Apple Pencil always writes. Taps on buttons still work. Each scene keeps its own ink.

**Swipe.** A clear horizontal swipe changes the scene: at least 76px, twice as long as it is high, under about a second, not from the screen edge. It is off while the pen is on, and dragging the subject never changes the scene.

**Keyboard.** Arrows, Page Up, Page Down, Space, Home and End move between scenes.

**Protection from accidental touches.** This is essential on the iPad:

- While two or more fingers are down, ignore them all and drop any waiting tap.
- While the Pencil is on the glass or hovering, and for 500ms after, ignore fingers. When the Pencil lands, cancel any waiting finger tap or finger stroke.
- Never cancel a Pencil stroke because of fingers. Safari also reports the Pencil as a touch with `touchType: "stylus"`, so count only the other touches.
- Never decide that a touch is a palm from its size. On a real iPad that blocks ordinary finger taps.
- Act on finger lift, once, and swallow the late native click.
- Block pinch and double-tap zoom, long-press menus, text selection and page bounce. Only the full-text panel scrolls.

# STEP 5. VOICE AND SOUND

- Record a natural British voice, soft and clear, for each scene. Use the Vibi connector if you have it. Speak slowly, about two words a second, with a pause of 0.6 to 0.85 seconds between sentences. Embed the recordings in the file.
- Tapping a word says that word. Record words separately rather than cutting them out of the sentence.
- One play/pause button starts and stops all speech. Changing the scene stops it.
- If you have no voice tool, use the device's `en-GB` voice at a rate of 0.8 and tell me you did.
- Effects are only soft, low water drops: sine tones that glide down for about 0.3 seconds, below 900Hz, quiet. A right answer gives two rising drops, a wrong one gives a lower one. No sound switch and no background noise.

# STEP 6. TECHNICAL RULES

- One HTML file with the library, fonts, shaders, voice and data inside it. No requests to the network. If you cannot embed Three.js, tell me straight away instead of linking to a CDN.
- Limit the pixel ratio to `min(1.7, devicePixelRatio, sqrt(2350000 / (width * height)))`. If 30 frames average more than 44ms each, lower the resolution by 20%, and repeat down to about half.
- Build each scene's world the first time it is visited. Stop rendering when the tab is hidden or a panel is open.
- Use a seeded random generator so the world looks the same every time.
- Respect `prefers-reduced-motion`. Give every icon button a label, and show keyboard focus.
- If WebGL or JavaScript fails, show the full exercise as a clean readable page.

# STEP 7. WORK IN ROUNDS

Do not build everything at once and hand it over.

1. Build only the main subject in its world. Take screenshots from the side, from the front and close to the eye. List what looks fake and fix it. Do this at least three times before you make any slides.
2. Build all scenes with their text. Look at every scene and ask: would a pupil guess the sentence with the text covered? If not, change the picture.
3. Add the controls, the pen, the touch protection, the voice and the full-text panel.
4. Test the finished file with the network off:
   - Every scene in both languages at 1280×800, 1180×820, 820×1180 and 390×844. Look at the screenshots, not only at the code.
   - No text cut off, covered by the subject or below the minimum size.
   - One-finger tap, two fingers, palm before, during and after the Pencil, pinch, double tap, long press, drag and swipe.
   - Fast tapping on Next through the whole deck, then back.
   - No console errors.
   - Every word on screen compared with the book.

Fix what you find and test again.

**Reject your own work if** the subject looks assembled from basic shapes, the background is a plain gradient, every scene looks the same, everything bobs in step, text sits on top of the subject, or the colours are toy-bright.

# WHAT TO GIVE ME

The finished HTML file, then a short message: which scenes it has, what you tested, and anything you could not test or had to replace.
