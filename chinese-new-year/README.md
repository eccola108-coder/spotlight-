# Chinese New Year (Spotlight 6, workbook p. 32, unit 5d, exercise 1)

`Chinese_New_Year.html` is the finished lesson: one file, works offline.

- Reading: the article in five golden scenes (garden, door, table, parade, feast). A tap on a sentence brings its place in the picture nearer; the Russian comes only with the button "Перевод", and then the same thought has the same colour in both languages.
- Exercise 1: the whole article on the left, the headings A-D on the right in the book's order. A mistake turns red at once. A right answer writes the letter in the box, marks the words that prove it and lights a lantern of the greeting: Gung, Hay, Fat, Choy! "Почему?" explains the answer in Russian.
- Key: 1 A, 2 D, 3 B, 4 C.
- Red pen, eraser, protection from accidental touches (`src/input.js`).
- The dragon on the first and the last page moves (`src/dragon.js`, WebGL); it opens its mouth when it is tapped.

## Voice

`voice/s1.mp3` ... `s16.mp3`: every sentence of `src/data.js`, read by "Elliot - Light & Professional" (Vibi, eleven_v4, speed 1.0), evened out to -19 LUFS. A sentence sounds only after a tap; a second tap says it again.

## Build

    node build.mjs

## Pictures

3D scenes made with Blender's Python module (`pip install bpy`, Cycles on the CPU): `render/render_all.sh <raw>` renders everything,
`python render/compose.py <raw> img` makes the webp files. The yellow-gold sky, as on the textbook page, is painted in `render/grade.py`.
The parade (sentences 13 and 14) shows what the book says: one big dragon carried on poles, lion dancers, a drummer, people with lanterns. The people are in `render/people.py` (joints, sculpted heads, clothes), the lion mask and its two dancers in `render/lion.py`.
The four lanterns are one dark picture and a separate layer of light for every lantern.

Fonts: Golos Text (`fonts/OFL.txt`); the Chinese signs in the pictures are Ma Shan Zheng (OFL), only the characters used.
