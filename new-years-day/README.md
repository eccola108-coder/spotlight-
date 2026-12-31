# New Year's Day (Spotlight 6, p. 31, exercise 3)

`New_Years_Day.html` is the finished lesson: one file, works offline.

- Reading: the text in five parts, each in its own room of Sherry's house. A tap on a sentence says it; the Russian comes only with the button "Перевод", and then the same thought has the same colour in both languages.
- Exercise: the whole text on the left, seven statements on the right (A Right, B Wrong, C Doesn't say). A right answer marks the proof in the text and lights a window of the house. "Почему так?" explains the answer.
- Key: 1 B, 2 A, 3 C, 4 B, 5 C, 6 B, 7 B.
- Red pen, eraser, protection from accidental touches (`src/input.js`).

## Voice

`voice/s1.mp3` ... `s9.mp3` (sentences) and `q1.mp3` ... `q7.mp3` (statements): Vibi, "Emmaline - young British girl", eleven_v4, normal speed, -18 LUFS.
They sound only after a tap; one more tap says the sentence again.

## Build

    node build.mjs

## Pictures

3D scenes made with Blender's Python module (`pip install bpy`, Cycles on the CPU): `render/render_all.sh` renders everything,
`render/compose.py <rendered> img` makes the webp files (`flames.py` first, for the fire in the dining room). The house is one dark picture and a separate layer of light for every window and the garland.
