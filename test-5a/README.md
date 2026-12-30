# Test 5 A and Test 5 B (Spotlight 6, Module 5, Test Booklet pp. 35–38 and 39–42)

Two HTML pages with the same tasks A–I, 50 questions, 80 marks, 40 minutes each. Everything is done by tapping; there is no keyboard. Both are trainers: a mistake is shown at once.

- `src/` – the page, shared by both variants: touch, Pencil and quiet drops (`input.js`), the test (`app.js`), the paper blank and the result (`print.js`, `print.css`). `data.js` holds the texts, key and explanations of variant A.
- `../test-5b/` – only what is different in variant B: its `data.js` and two photos.
- `media/` – font and pictures.
- `build.py` – puts together `Test_5A.html` and `../test-5b/Test_5B.html`.
- `tools/check.js` – `node tools/check.js Test_5A.html` or `… ../test-5b/Test_5B.html`: finger, palm, Pencil, recording, time, marks, notes, paper.
- `tools/necklace.html` – the drawing for question 46 a.

The page opens as soon as the test itself has arrived; the photos and the recording (the longest part) follow. Until then only «Тест загружается…» is seen.

**Not in git:** `media/test5a.mp3` (the textbook's recording, the same for both variants) and the finished pages that contain it.
To build, make it from the full track. The announcement at the start is cut off, so that it begins with the example:

    ffmpeg -ss 12.6 -i full.mp3 -af "volume=-5dB,afade=t=in:d=0.15" -ac 1 -b:a 80k media/test5a.mp3

The starts of the questions in it are `marks` in `data.js`.
