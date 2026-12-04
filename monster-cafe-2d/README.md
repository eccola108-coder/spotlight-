# Monster Café — "Are you hungry?" (2D deck + reusable riso kit)

Spotlight exercise 4 *Talk to your classmate* (Are you hungry? — No, I'm not. I'm thirsty. — Here is some water.
Drinks: orange juice, tea, lemonade, cola · Food: chocolate, cake, salad, cheese) as a 2D motion-graphics deck.
No 3D, no external libraries: SVG + Web Animations API only, so it runs smoothly on an iPad.

| file | what |
|---|---|
| `Are_you_hungry_Monster_Cafe.html` | **the deck, one offline file** (fonts, art, voice inside, ~370 KB). Upload this one to Neocities. |
| `index.html` | the same deck, loading the kit files below (for editing) |
| `lib/riso-monsters.js` | **rigged 2D monsters** (Mog the fluffy one, Blip the drop) — reusable |
| `lib/riso-food.js` | **kawaii food & drinks** (9 items) — reusable |
| `lib/riso-fx.js` | stage scaling, voice player, synth sounds, ink-blob transition, confetti, Apple Pencil dot, drag |
| `lib/riso-kit.css` | the look: lilac paper, two-ink type, grain, halftone, print cards |
| `fonts/` | Baloo 2 + Nunito (Nunito has Cyrillic) |
| `audio/elliott/` | **29 voice clips**, ElevenLabs *Elliott – Warm, Mid-Tone, 30-Something British Male* |
| `tools/build_offline.py` | rebuilds the one-file version: `python3 tools/build_offline.py` |

## Slides
1. **hungry / thirsty** — tap Mog (tummy rumbles, drool) or Blip (tongue out, sweat, pale). Words are voiced.
2. **Menu** — the textbook table as a café board; every card and both headers are voiced.
3. **Feed the monsters** — drag each item to Blip (Drinks) or Mog (Food); wrong one → head shake.
4. **The dialogue** — plays the book dialogue by itself (bubbles, the glass of water slides across, Blip drinks). Bubbles replay on tap.
5. **Monster café game** — 8 customers. A question is asked, the pupil picks the customer's answer, then gives the right food or drink. Gold star = first try.
6. **Talk to your classmate** — lift the lid for a surprise item; pupils make the dialogue; the speaker plays the model.

Arrows bottom-right (or keyboard ← →). Open a slide directly with `#3` etc. Red dot follows the Apple Pencil.

## Voice clips (`audio/elliott/*.mp3`)
`hungry thirsty water orange_juice tea lemonade cola chocolate cake salad cheese drinks food are_you_hungry are_you_thirsty yes_i_am no_im_not_im_thirsty no_im_not_im_hungry here_is_some_water here_is_some_orange_juice here_is_some_tea here_is_some_lemonade here_is_some_cola here_is_some_chocolate here_is_some_cake here_is_some_salad here_is_some_cheese thank_you talk_to_your_classmate`

Voice id `0eNfhIaWmmTRBCR4uMbx`, model `eleven_multilingual_v2`; recorded as one take and cut into clips (saves credits). Reuse them in other decks instead of generating again.

## Reusing the kit
```html
<link rel="stylesheet" href="lib/riso-kit.css">
<script src="lib/riso-food.js"></script><script src="lib/riso-monsters.js"></script><script src="lib/riso-fx.js"></script>
<script>
RisoFX.stage(document.querySelector('#stage'));            // 1600×900 stage, scaled to the screen
RisoFX.voice.map = { hungry: 'audio/elliott/hungry.mp3' };   RisoFX.say('hungry');
const mog = RisoMonsters.create('mog', { palette: 'pink' }); box.appendChild(mog.el);
mog.act('eat');          // enter bounce hop nod shake eat drink rumble pant wave cheer give
mog.mouth('open');       // smile open talk chew o sad gulp tongue drool
mog.look(.5, -.2); mog.talk(1200); mog.tint('thirsty');
box2.innerHTML = RisoFood.svg('cake');                       // water orange_juice tea lemonade cola chocolate cake salad cheese
RisoFX.inkWipe(() => showNextSlide(), { x: 1500, y: 840 }); RisoFX.confetti(800, 400); RisoFX.sfx('chomp');
</script>
```
Palettes: `pink blue green orange sun lilac`. Kinds: `mog`, `blip`.
