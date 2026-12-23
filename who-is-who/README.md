# Guess who is who

A 2D lesson game for Exercise 4 «Guess who is who. Write the numbers in the boxes.» (is wearing / isn’t wearing / is holding).
Open `Who_is_who.html`: one file, fonts inside, works offline on an iPad.

| slide | what happens |
|---|---|
| Cover | the curtain is closed, a magnifying glass shows who is behind it (it can be dragged); Start opens the curtain |
| Sam | six things to put on and take off; the sentence changes with Sam: *isn’t wearing → is wearing*, *is holding a teddy* |
| 1–5 | the sentences of the book in the book order; tap a child or drag the number into a box A–E, the glass checks every clue on the picture |
| End | the group photo with the solved exercise, stars for the first try; tap a child to read the sentence again |

Answers: A – 1 Jordan, B – 2 Marta, C – 3 Andy, D – 5 Chris, E – 4 Polly.
Sentence 3 suits boy A too until sentence 1 has named him; then the game takes no star and chip 1 pulses.

**Controls:** arrows on a keyboard; «Перевод» appears after the answer; Apple Pencil writes in red, the red pen button lets a finger write.

**Source:** `src/rig.js` (jointed children, one pose = one object), `src/kids.js` (the five children, Sam, clothes), `src/scene.js` (theatre, glass, actions),
`src/deck.js` (slides), `src/input.js` (touch, Pencil, protection from accidental touches), `src/sound.js` (water drops), `src/style.css`.

Build: `npm i --prefix <folder> @fontsource-variable/fredoka @fontsource-variable/nunito && node build.mjs <folder>`

All pictures are drawn in SVG. Fonts: Fredoka, Nunito (SIL Open Font License).
