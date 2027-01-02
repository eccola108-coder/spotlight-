# Now or temporary?

Spotlight 6 workbook, Grammar Practice 5, exercise 7: mark the statements N (happening now) or T (temporary).

Open `Now_or_Temporary.html`. It is one file and works without the internet.

## What the pupil does

1. Reads what N and T mean. Each letter has a line of time from "now" to "in June".
2. Marks five statements. Each one has its own 3D room. The time drum on the right turns from "now" to "in June" and shows whether the action is still going on.
3. Wins a gear for every right answer, puts the five gears into the clock and starts it. The finished exercise then stands beside the clock.

- A wrong letter turns red at once and can be put right.
- «Перевод» shows the Russian only when asked for. «Почему так?» explains the answer after it is found.
- The numbers and the clock at the top open any page at once.
- «Ещё раз» gives the same five statements in a new order.
- Red pen, «Стереть» and protection from palm and two-finger touches work on every page.

Key: 1 T, 2 N, 3 T, 4 T, 5 N. It was worked out from the meaning of the sentences, not copied from the teacher's book.

## Files

- `src/`: page, styles, game code, font (Onest)
- `render/`: the rooms and the clock, modelled in Python for Blender (`bpy`); `textures.py` draws the calendars, screens and book pages
- `pictures/`: the finished pictures
- `tools/build.py`: puts everything into one file
- `tools/touch-test.js`: finger, palm, Pencil and two-finger checks

```
python render/textures.py
python render/go.py OUT office:0 nursery:0b rain:6 --w 1680 --s 24     # room:stop, 0 now … 5 in June, 6 night
python render/clock.py OUT bg --w 1800 && python render/clock.py OUT gears --w 1400
python tools/build.py OUT Now_or_Temporary.html
node tools/touch-test.js "$PWD/Now_or_Temporary.html"
```
