# Pictures: how they were painted

Everything is painted: 21 big pictures (20 lines + the word "pour"), 11 small cards and four quiet backgrounds made from the big ones.
Sheets A–C came from ElevenLabs; all the rest came from Wellflow (GPT image model, `/v1/images/edits`, sheet A attached as the style reference, one picture per request, 1672×941).
Retouched by hand afterwards: hands on "anew" and "walls" repainted as backs of hands (the boy is seen from behind / from his left side), extra hands removed (dinosaur, football, bed, flashcard), the flag made teal.
A picture that is missing can borrow another one (`SPARE` in `src/scenes.js`).

One sheet = one 16:9 image with a grid of panels: `split_sheet.py` cuts it, `prepare_art.py panels` makes the web pictures.
Then add the movement recipe in `src/scenes.js` and the small crop (`CROP`) in `src/app.js`, and run `node build.mjs`.

## Common beginning of every prompt (a finished sheet is attached as the reference)

Create the next production sheet of four finished illustrations for the same children's picture book: a single 16:9 image divided into a clean 2x2 grid of four equal 16:9 panels, separated by thin plain white gutters. No text, letters, captions or labels anywhere. The attached reference is an earlier sheet of the same book. Match it exactly: hand-painted gouache technique (visible dry-brush texture, broken paint edges, soft painted shading, no ink outlines) and the same boy. THE BOY, identical in every panel: about eight years old, messy brown hair, freckles, rosy cheeks, small round nose, big open smile, gold paper crown with five points, berry-red knitted jumper, long teal knitted scarf with fringe, navy trousers, brown winter boots with cream fur cuffs. Ordinary small human ears: NO animal ears, NO tail in this sheet. Two arms, two legs, five fingers. COMPOSITION: the boy and main action in the RIGHT HALF, large and fully inside the frame with clear air above the crown; LEFT HALF quieter background with no important figures. Rich but gently muted colours: berry red, teal, warm gold, plum blue, cream. Funny, warm, never scary.

## Sheet C (2x2, painted): elastic, shrink, liquid, sink

1. elastic: a warm kitchen; one super-stretchy, looping red-sleeved arm reaches a cookie jar on a high shelf, the other arm is a springy wave.
2. shrink: the boy, as small as a thumb, on a wooden table among a giant teacup with steam, a gingerbread star, a red bauble, a pencil and a ladybird.
3. liquid: the boy's head, shoulders and hand are clear shining turquoise liquid with the gold crown on top; below the chest a swirling stream runs into a glossy puddle, drops and bubbles.
4. sink: a big old white ceramic sink with a brass tap; the water-boy slides feet first in a merry whirlpool down the drain, laughing, arms up, crown on; soap bubbles, a yellow rubber duck, blue-white tiles, a quiet window on the left.

## Single pictures, part 1 (painted): planets, aliens, past, dinosaur

1. planets: plum-blue space; a small round berry-red rocket with a teal nose, the boy leans out of the round window in a clear glass bubble helmet over the crown and waves; a ringed striped planet and a teal moon on the left.
2. aliens: a lilac planet; the boy in the helmet in the middle of about twelve friendly, very different aliens; two moons.
3. past: a glowing spiral time tunnel; the boy in a time machine made from an old grandfather clock lying like a sledge, brass gears and a lever; a knight's helmet, a pyramid and a sailing ship far away on the left.
4. dinosaur: a sunny prehistoric valley, giant ferns, a lake, a gently smoking volcano; the boy rides the neck of a big friendly long-necked green dinosaur walking left.

## Single pictures, part 2 (painted): plans, start, best, party

1. plans: a cosy evening room; the boy points at a wall of his crayon drawings (kangaroo, wings, brick wall, wave with a surfboard, water drop, red rocket, ringed planet, green alien, clock, long-necked dinosaur) joined with red string, no writing.
2. start: a bright winter morning; the boy bursts out of a berry-red front door running left, a rolled plan in his hand, snow spraying.
3. best: sunrise above a sea of clouds; the boy on a snowy summit, fist raised, a tall pole with a plain teal flag with one gold star.
4. party: a square at midnight, a clock tower at exactly twelve; the boy jumps with arms up; a kangaroo with a teal bow tie, a green dinosaur with a string of lights, four small aliens with party hats, a mum clapping, fireworks, confetti (no animal ears on the boy).

## Card sheet F (painted; grid of 4 columns x 3 rows, twelve small 4:3 panels, one clear action in the centre, simple muted background)

r_mum (washes dishes with mum: long brown hair, green cardigan), r_book (reads), r_swim (goggles, crown, orange vest), r_tidy (puts a teddy and cars into a toy box),
r_sport (football), r_kind (shares a sandwich with a girl: black curly hair, yellow jumper), r_bed (asleep, crown on the bedpost, low moon), r_words (a flashcard with an apple),
p_make (hand on heart, other palm raised), p_keep (waters a plant that has flowered), p_break (sad beside a drooping plant), pour (small version, not used: a hand in a red sleeve pours orange juice from a glass jug into a glass).

## Extra picture (painted)

pour: a kitchen in warm morning light; the boy pours orange juice from a big glass jug into a tall glass; oranges and a snowy window on the left.
