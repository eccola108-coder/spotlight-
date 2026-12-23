# Lantern party

2D presentation-game for Ex. 2, p. 30: put the words in the correct order (Present Continuous, questions and negatives).
Open `Lantern_party.html` in any browser; it is one file and works without the internet.

- **How it works:** every word is a paper lantern. Tap or drag the lanterns onto the string; a firefly checks them one by one and lights the right ones. A wrong lantern shakes and goes back, the lit ones stay. After two mistakes the right next lantern glows. When the sentence is right, the scene acts it out.
- **Slides:** cover, 2 rule slides (question: *is* goes first; negative: *is + not = isn’t*), 6 sentences in the book order, the end with all the answers.
- **Bar:** back, once more, 1–6 (tap to jump), red pen, wipe (only when there is ink), next. Apple Pencil always writes. A finger tap on the picture of a solved slide plays the scene again.

Source is in `src/`. Rebuild:

```
npm i --prefix <folder> @fontsource-variable/fredoka @fontsource-variable/nunito
node build.mjs <folder>
```

Fonts: Fredoka and Nunito (SIL Open Font License). All pictures are drawn in code (SVG).
