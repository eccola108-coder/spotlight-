# Easter in Russia (Spotlight 6, workbook p. 32, unit 5d, exercise 3)

`Easter_in_Russia.html` is the finished lesson: one file, works offline. It is the second article for exercise 3; the first one is in `../victory-day`, exercises 1 and 2 of the same page are in `../chinese-new-year` and `../chinese-new-year-factfile`.

The book asks for an article about a special celebration and gives only a plan of seven points. The article is the teacher's own text, checked and made a little shorter (`src/data.js`).

- The first page is the list of tasks: 1 the plan, 2 writing the article (each of the four paragraphs can be opened by itself), 3 the article with pictures, 4 the whole text. Each opens at once; the button "Задания" leads back from every page. A paragraph that is written begins again when it is opened from the list.
- The task as printed in the book. A tap on a point of the plan shows the model sentence of Ex. 1 and its place on the picture of Ex. 1; its Russian comes only with the button "Перевод".
- Writing: four paragraphs, thirteen sentences. The pupil puts each sentence together from ready pieces; no keyboard. The picture is a pencil drawing at first; with every right piece a brush paints the next part of it. A wrong piece turns red at once.
- "Подсказка" gives the sentence in Russian and, where there is one, the matching sentence of Ex. 1; after the sentence is ready the same button is "Почему?".
- The finished article on two pages: a tap on a sentence shows its picture, the Russian is on request.
- The last page, for the teacher: the whole text on one sheet. "Перевод" shows the whole text in Russian, or only the sentence that was tapped.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

The calendar in the picture of sentence 2 shows the real dates of Orthodox Easter: 12 April 2026, 2 May 2027, 16 April 2028.

## Build

    node build.mjs

The recordings lie in `voice/s1.mp3` ... `voice/s13.mp3` (one for each sentence, a young British voice, about -19 LUFS); a sentence is spoken only after a tap. Without them the page works too, only silently.

## Pictures

3D scenes made with Blender's Python module (`pip install bpy`, Cycles on the CPU) with the modelling kit of `../victory-day/render` and `../chinese-new-year/render`.

    render/render_all.sh <python> <raw>        # the cover and thirteen scenes, two at a time
    python render/compose.py <raw> img         # sky, colour, glow, the pencil drawings, webp, img/pics.json

`render/props.py` holds the things of Easter (painted eggs, kulich, paskha, candles, pussy willow, baskets, bells, the stove, apple trees in blossom, the church), `render/pics.py` the scenes `s1` ... `s13` (one for each sentence) and the cover. `render/golos-xb.ttf` is a small part of Golos Text (SIL Open Font License, see `../chinese-new-year/fonts/OFL.txt`).
