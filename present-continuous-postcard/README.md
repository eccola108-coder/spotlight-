# Present Continuous: a postcard from St Petersburg

Exercise 8: ten verbs of Ann's postcard are put into the Present Continuous. Nothing is typed.

Open `Present_Continuous_Postcard.html`. It is one file and works without the internet.

## What the pupil does

1. Looks at the rule: the hero (I, Betty, We) and the kind of sentence change the example.
2. Completes five pages of the postcard, two gaps on each. Step 1: am, is or are. Step 2: the form of the verb. A card is tapped or carried to the gap.
3. Reads the whole letter with the ten answers and sees how many were right at the first try.

- A wrong card turns red at once, the hint opens, and the answer can be put right.
- A right answer shows how the word changes: write loses e, plan doubles n.
- «Перевод» turns the picture over to the Russian text. «Почему так?» explains both answers when the page is done.
- Red pen, «Стереть» and protection from palm and two-finger touches work on every page; every page keeps its own notes.
- No voice-over; quiet water drops for right and wrong.

The sentences, pictures, translations and key come from the teacher's own first version of the lesson.

## Files

- `src/`: page, styles, code
- `assets/`: pictures, font (Manrope), three.js for the falling leaves, licences
- `build.py`: puts everything into one file
- `tools/touch-test.js`: the exercise, finger, palm, Pencil and two-finger checks

```
python3 build.py
node tools/touch-test.js "$PWD/Present_Continuous_Postcard.html"
```
