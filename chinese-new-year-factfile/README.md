# Chinese New Year: Factfile (Spotlight 6, workbook p. 32, unit 5d, exercise 2)

`Chinese_New_Year_Factfile.html` is the finished lesson: one file, works offline. Exercise 1 of the same page is in `../chinese-new-year`; the article, its Russian, the fonts and Elliot's recordings come from there.

- The article: two pages beside a long picture scroll. A tap on a sentence says it and brings its place nearer; the Russian comes only with the button "Перевод".
- Exercise 2: the whole article on the left, the factfile as printed in the book on the right. The pupil taps a word of the article and it goes into the chosen gap; no keyboard, no cards with ready answers. While the finger is down, the word is shown large above it and the finger may slide to the next one. A wrong word turns red at once.
- The picture is a Chinese town on a scroll in which seven things are missing. Every right word unrolls its place and brings the thing: 1 spring, 2 decorate, 3 hair, 4 rice, 5 displays, 6 dragons, 7 drums. For gap 1 "Spring" in "Spring Festival" counts too.
- "Подсказка" gives the line in Russian and marks the sentence; after a right answer the same button is "Почему?".
- The end: the whole scroll and the completed factfile; a tap on a line says the sentence of the article and shows its place.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

The photo of the page has no teacher's key; the answers are taken from the article.

## Build

    node build.mjs

## Pictures

3D scenes made with Blender's Python module (`pip install bpy`, Cycles on the CPU) with the modelling kit of `../chinese-new-year/render`.

    render/render_all.sh <raw>                 # seven places without and with their thing, the long scroll, the roller
    python render/compose.py <raw> img         # silk sky, colour, glow, webp, img/pano.json

`render/scroll.py` holds the town: `p1` ... `p7` are the places, `pano` is the whole scroll from day (left) to night (right).
