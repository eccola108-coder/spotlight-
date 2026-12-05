# Hungry or Thirsty?: 2D motion deck (Spotlight, ex. 4 "Talk to your classmate")

The deck is fully 2D (SVG + GSAP, no three.js). All art, motion, transitions and characters were made for this lesson.
The voice is ElevenLabs **Elliot**. It is built on the reusable [`../kit-2d`](../kit-2d) library.

**On an iPad, or with no internet:** open **`Hungry_Thirsty_2D_offline.html`**. This single file (~850 KB)
contains everything: fonts, GSAP, art and all 30 voice clips. It opens from Files, Safari, AirDrop or a USB stick.
`index.html` is the editable source version. It needs to be served over http, or opened from a checkout of this repository.

## Slides
| # | slide | what happens |
|---|---|---|
| 0 | **Title** | 3D-style extruded title letters drop in, 9 food items orbit the title, Chef Kenta and Pom the panda pop up and wave. Tap the words to hear them. |
| 1 | **How do you feel?** | Two panels. *hungry*: Pom's tummy rumbles ("Grrr!"), he drools and dreams of cake. *thirsty*: the chef's tongue is out, a sweat drop falls, he fans himself under a smiling sun. Tap a panel to hear the word. |
| 2 | **Drinks** | A liquid-filled title. Cards deal in for orange juice, tea, lemonade and cola, each with its own idle motion (bubbles, steam, fizz, waves). Tap a card to hear the word and see a reaction burst. |
| 3 | **Food** | A candy-stripe title. Cards for chocolate (shine sweep), cake (flickering candle), salad and cheese. |
| 4 | **Drinks or food?** | Rebuild the textbook table: drag each picture, or tap it and then tap a column. Right answers snap into the table's row order and are spoken; wrong ones buzz and bounce back. Confetti when the table is complete. |
| 5 | **Dialogue** | Sushi-bar scene (noren curtain, paper lanterns, round window with a mountain view). Chef Kenta: *Are you hungry?* Pom the panda (tongue out, fanning): *No, I'm not. I'm thirsty.* The chef picks up the glass: *Here is some water.* The glass flies over, Pom drinks it empty ("Ahh!"). Lip-sync and karaoke-style highlighting follow the real word timings. Tap a script line to replay it. |
| 6 | **Your turn!** | No example here (the voiced example is the Dialogue slide): the pupil builds the dialogue on their own. Pick line A (*Are you hungry? / thirsty?*), line B (*Yes, I am. / No, I'm not. I'm hungry. / No, I'm not. I'm thirsty.*) and the item for *Here is some…*; the slot reels roll to show the chosen feeling and item. Illogical choices buzz and bounce ("No, I'm not. I'm hungry" after "Are you hungry?", or a drink for a hungry panda). Nothing is voiced while building; **Listen** stays grey until all three lines are chosen, then the chef and Pom perform the pupil's dialogue (lip-sync, hand-over, eating/drinking). Tap a chosen line to change it; **New** starts an empty dialogue. |
| 7 | **Listen and tap!** | 8 rounds: hear a word and tap the right picture. Stars fill up, Pom cheers or shakes his head. Shows the score at the end. |
| 8 | **Well done!** | Celebration: falling food (physics), confetti, both characters cheer. *Well done! Thank you!* |

Controls: ← → keys, the round buttons, or a swipe. Bottom-left: the **exercises** button (four squares) opens a menu of all 9 exercises (the current one is yellow; tap any to jump straight there), then sound on/off and the **pen**: draw or write on top of any slide (in red; the bin clears it). While the pen is on, taps draw instead of pressing things on the slide; the drawing is cleared when you change slides.
To open a given slide directly, add its number to the URL, e.g. `index.html#5`.

## Motion & design notes
- Design: a 1920×1080 stage scaled to fit any screen. Sticker-style ink outlines and hard "lip" shadows, a Fredoka/Nunito type pair,
  a palette taken from the textbook's orange table header, drifting colour blobs with a grain texture, and a rotating sunburst on the title and finale.
- Four custom transitions, each with a spinning food badge: **liquid** (two wavy layers rise, bubbles, then drain), **bubbles** (circle burst),
  **stripes** (diagonal panels), **iris** (circle wipe with an expanding ring).
- The characters are **Chef Kenta**, a Japanese sushi chef (white kappōgi coat, navy apron with a fish crest, twisted hachimaki headband), and **Pom the panda** in a gingham napkin bib. They are rigged: two-bone arms, springy ears (the chef's headband tails swing instead), mouth shapes that morph (MorphSVG), blinking, glances, a 2.5D head turn and squash & stretch.
  Held props follow the hand every frame and stay upright.
- Pom's lines play at 1.12× speed with the pitch shifted up (a small, cute voice). The chef's play at 0.95× (a calmer, deeper voice). This gives two different voices from one Elliot recording.

## Files
- `index.html`, `deck.css`, `deck.js`: the lesson
- `build-offline.mjs`: `node build-offline.mjs` rebuilds `Hungry_Thirsty_2D_offline.html` (no npm packages needed)
- voice clips: `../kit-2d/voice/elliot/` (shared library, so other lessons can reuse them)
