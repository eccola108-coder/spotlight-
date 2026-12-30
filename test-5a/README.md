# Test 5 A (Spotlight 6, Module 5, Test Booklet pp. 35–38)

One HTML page: tasks A–I, 50 questions, 80 marks, 40 minutes. Everything is done by tapping; there is no keyboard.

- `src/` – the page: texts, key and explanations (`data.js`), touch, Pencil and quiet drops (`input.js`), the test (`app.js`), the paper blank and the result (`print.js`, `print.css`).
- `media/` – font and pictures.
- `build.py` – puts everything into `Test_5A.html`.
- `tools/check.js` – `node tools/check.js Test_5A.html`: finger, palm, Pencil, recording, time, marks, notes, paper.
- `tools/necklace.html` – the drawing for question 46 a.

**Not in git:** `media/test5a.mp3` (the textbook's recording) and the finished `Test_5A.html` that contains it.
To build, make it from the full track. The announcement at the start is cut off, so that it begins with the example:

    ffmpeg -ss 12.6 -i full.mp3 -af "volume=-5dB,afade=t=in:d=0.15" -ac 1 -b:a 80k media/test5a.mp3

The starts of the questions in it are `marks` in `data.js`.
