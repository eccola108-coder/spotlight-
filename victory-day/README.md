# Victory Day in Russia (Spotlight 6, workbook p. 32, unit 5d, exercise 3)

`Victory_Day_in_Russia.html` is the finished lesson: one file, works offline. Exercises 1 and 2 of the same page are in `../chinese-new-year` and `../chinese-new-year-factfile`.

The book asks for an article about a special celebration and gives only a plan of seven points. The article is the teacher's own text, word for word (`src/data.js`).

- The task as printed in the book. A tap on a point of the plan shows the model sentence of Ex. 1 and its place on the picture of Ex. 1; its Russian comes only with the button "Перевод".
- Writing: four paragraphs, sixteen sentences. The pupil puts each sentence together from ready pieces; no keyboard. An old photograph gets its colours back piece by piece. A wrong piece turns red at once.
- "Подсказка" gives the sentence in Russian and, where there is one, the matching sentence of Ex. 1; after the sentence is ready the same button is "Почему?".
- The finished article on two pages: a tap on a sentence shows its picture, the Russian is on request.
- The notebook: the plan and the beginnings of the sentences; a tap opens the rest.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

## Build

    node build.mjs

Recordings, when there are any, lie in `voice/s1.mp3` ... `voice/s16.mp3`; a sentence is spoken only after a tap.

## Pictures

3D scenes made with Blender's Python module (`pip install bpy`, Cycles on the CPU) with the modelling kit of `../chinese-new-year/render`.

    render/render_all.sh <python> <raw>        # the cover, sixteen scenes, the parade on the television
    python render/compose.py <raw> img         # sky, colour, glow, the old photographs, webp, img/pics.json

`render/folk.py` holds the people, `render/town.py` the town, `render/scenes.py` the scenes `s1` ... `s16` (one for each sentence).
