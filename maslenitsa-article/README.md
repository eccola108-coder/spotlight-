# Maslenitsa in Russia (Spotlight 6, workbook p. 32, unit 5d, exercise 3)

`Maslenitsa_in_Russia.html` is the finished lesson: one file, works offline. It is the third article for exercise 3, after `../victory-day` and `../easter`; exercises 1 and 2 of the same page are in `../chinese-new-year` and `../chinese-new-year-factfile`.

The book asks for an article about a special celebration and gives only a plan of seven points. The text was made from the teacher's earlier speech "Happy Maslenitsa!" (exercise 5c), changed to fit that plan and agreed with the teacher (`src/data.js`).

- The first page is the list of tasks: 1 the plan, 2 writing the article (each of the four paragraphs can be opened by itself), 3 the article with pictures, 4 the whole text. Each opens at once; the button "Задания" leads back from every page. A paragraph that is written begins again when it is opened from the list.
- The task as printed in the book. A tap on a point of the plan shows the model sentence of Ex. 1 and its place on the picture of Ex. 1; its Russian comes only with the button "Перевод".
- Writing: four paragraphs, thirteen sentences. The pupil puts each sentence together from ready pieces; no keyboard. The picture is seen through a frozen window at first; with every right piece the sun melts the next part of the frost. A wrong piece turns red at once.
- "Подсказка" gives the sentence in Russian and, where there is one, the matching sentence of Ex. 1; after the sentence is ready the same button is "Почему?".
- The finished article on two pages: a tap on a sentence shows its picture, the Russian is on request.
- The last page, for the teacher: the whole text on one sheet. "Перевод" shows the whole text in Russian, or only the sentence that was tapped.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

## Build

    node build.mjs

The recordings lie in `voice/s1.mp3` ... `voice/s13.mp3` (one for each sentence, a young British voice, about -19 LUFS); a sentence is spoken only after a tap. In `s1.mp3` the word "Maslenitsa", stressed on its first syllable, is taken from the recordings of the deck "Happy Maslenitsa!" (there it was written for the voice as "Ма́сленица"; written in Latin letters it gets the stress on the second syllable). `voice/tune.mp3` is the balalaika of the deck "Happy Maslenitsa!" (5.6 s): it plays by itself on the first page when the browser allows it, otherwise with the first tap; later a tap on the title or the picture of the first page plays it again or stops it. Without these files the page works too, only silently.

## Pictures

The figures are the 3D scenes of the teacher's own deck "Happy Maslenitsa!", photographed at a higher resolution and put on new backgrounds; nothing in them was modelled again.

    python render/patch.py Happy_Maslenitsa.html      # makes live.html, a copy of that deck whose camera can be moved
    node snap.cjs lay "$(python render/layers.py)"    # the figures with transparent ground; snap.cjs must lie beside live.html
    python render/compose.py lay img                  # thirteen pictures, the same through a frozen window, the cover, the sun

`img/model.webp` is the picture of Ex. 1 from `../chinese-new-year`.
