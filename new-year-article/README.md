# New Year in Russia (Spotlight 6, workbook p. 32, unit 5d, exercise 3)

`New_Year_in_Russia.html` is the finished lesson: one file, works offline. It is the fourth article for exercise 3, after `../victory-day`, `../easter` and `../maslenitsa-article`; exercises 1 and 2 of the same page are in `../chinese-new-year` and `../chinese-new-year-factfile`.

The book asks for an article about a special celebration and gives only a plan of seven points. The text was made from the teacher's earlier speech "Happy New Year!" (exercise 5c), changed to fit that plan (`src/data.js`).

- The first page is the list of tasks: 1 the plan, 2 writing the article (each of the four paragraphs can be opened by itself), 3 the article with pictures, 4 the whole text. Each opens at once; the button "Задания" leads back from every page. A paragraph that is written begins again when it is opened from the list.
- The task as printed in the book. A tap on a point of the plan shows the model sentence of Ex. 1 and its place on the picture of Ex. 1; its Russian comes only with the button "Перевод".
- Writing: four paragraphs, twelve sentences. The pupil puts each sentence together from ready pieces; no keyboard. The picture is dark at first; with every right piece a sparkler lights the next part of it. A wrong piece turns red at once.
- "Подсказка" gives the sentence in Russian and, where there is one, the matching sentence of Ex. 1; after the sentence is ready the same button is "Почему?".
- The finished article on two pages: a tap on a sentence shows its picture, the Russian is on request.
- The last page, for the teacher: the whole text on one sheet. "Перевод" shows the whole text in Russian, or only the sentence that was tapped.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

## Build

    node build.mjs

The recordings are `voice/s1.mp3` ... `voice/s12.mp3`, one for each sentence (a young British voice, about -19 LUFS), spoken only after a tap. `s6.mp3` and `s12.mp3` come from the deck "Happy New Year!", where these sentences are word for word the same; the other ten were recorded for this lesson with the same voice. "31st December" is read "the 31st of December". `voice/tune.mp3` is the opening tune of that deck (5.9 s): it plays by itself on the first page when the browser allows it, otherwise with the first tap; later a tap on the title or the picture of the first page plays it again or stops it.

## Pictures

The figures are the 3D scenes of the teacher's own deck "Happy New Year!", photographed at a higher resolution and put on new backgrounds. Only three things were added to them: a bucket with foam, a broom and a television set (`render/scenes.js`).

    python render/patch.py Happy_New_Year.html        # makes live.html, a copy of that deck whose camera can be moved
    python render/shots.py > shots.json
    node snap.cjs lay shots.json                      # the figures with transparent ground; snap.cjs and scenes.js must lie beside live.html
    node snap.cjs lay shots.json fw                   # the fireworks once more by themselves, otherwise they are not complete
    python render/compose.py lay img                  # twelve pictures, bright and dark, the cover, the sparkler

`img/model.webp` is the picture of Ex. 1 from `../chinese-new-year`.
