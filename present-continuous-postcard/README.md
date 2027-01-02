# Present Continuous: a postcard from St Petersburg

Exercise 8: ten verbs of Ann's postcard are put into the Present Continuous. Nothing is typed.

Open `Present_Continuous_Postcard.html`. It is one file and works without the internet.

## What the pupil does

1. Looks at the rule: the hero (I, Betty, We) and the kind of sentence change the example.
2. Completes five pages of the postcard, two gaps on each. Step 1: am, is or are. Step 2: the form of the verb. A card is tapped or carried to the gap.
3. Reads the whole letter with the ten answers and sees how many were right at the first try.

- A wrong card turns red at once and can be put right.
- A right answer shows how the word changes: write loses e, plan doubles n.
- A tap on the picture turns it over to the Russian text.
- Red pen, «Стереть» and protection from palm and two-finger touches work on every page; every page keeps its own notes.
- Voice only after a tap: a tap on a finished sentence says it, one more tap says it again. A sentence with an empty gap stays silent, so the voice does not give the answer away. The example of the rule and every sentence of the letter can be heard too.
- Quiet water drops for right and wrong.

The sentences, pictures, translations and key come from the teacher's own first version of the lesson.

## Files

- `src/`: page, styles, code
- `assets/`: pictures, font (Manrope), three.js for the falling leaves, licences
- `assets/voice/`: one recording for each sentence (`a`, `s`, `z`: the letter, `r`: the rule). Vibi, "Emmaline - young British girl", eleven_v4, normal speed (`r02`, `r22`, `z1`: 0.88), -18 LUFS
- `build.py`: puts everything into one file
- `tools/touch-test.js`: the exercise, the voice, finger, palm, Pencil and two-finger checks

```
python3 build.py
node tools/touch-test.js "$PWD/Present_Continuous_Postcard.html"
```
