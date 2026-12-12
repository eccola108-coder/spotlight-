# Do or Does? — 3D interactive deck

Spotlight exercise 2 (*Fill in do, does, don't or doesn't*) as a 3D lesson game.

Built on open-source projects from GitHub:
- [hakimel/reveal.js](https://github.com/hakimel/reveal.js) — the presentation engine (slides, auto-animate, controls, progress)
- [mrdoob/three.js](https://github.com/mrdoob/three.js) — real-time 3D: PBR materials, soft shadows, ACES tone mapping,
  `Sky` (physical sky), `UnrealBloomPass`, `RoomEnvironment`, `RoundedBoxGeometry`
- [greensock/GSAP](https://github.com/greensock/GSAP) — animation timelines for the rig and the UI
- [catdad/canvas-confetti](https://github.com/catdad/canvas-confetti) — confetti

## Files
| file | what |
|---|---|
| `index.html` | the deck (reveal.js slides + glass UI over a full-screen WebGL canvas) |
| `app.js` | game logic: drag & drop, hints, scoring, Apple Pencil ink, sounds |
| `rig.js` | **character rig** — procedural rigged kids (bones, face rig, hair springs, poses, actions) + robot + props |
| `cast.js` | the nine characters (configs for the rig) |
| `world.js` | renderer, post-processing (bloom + colour grade + vignette), cinematic camera |
| `scenes.js` | nine lit sets: St Petersburg on the Neva, bedroom at sunrise, sports ground, school canteen, living room with TV glow, kitchen, bedroom at night, tennis court, theatre stage |
| `rig-demo.html` | rig playground: all characters + buttons for every action |

## Rig API
```js
import { createCharacter } from './rig.js';
const kid = createCharacter({ girl: true, hairStyle: 'ponytail', top: '#ef4444' });
scene.add(kid.root);
kid.act('wave');            // wave nod shake cheer clap stretch think refuse eat swing laugh point jump chew
kid.say(1.5);               // lip-flap for 1.5 s
kid.expr('big');            // happy big sad surprised yawn neutral
kid.setPose('sit', .4);     // rest sit sitHands lie holdR photo racket chin
kid.lookAt(otherKid.head);  // head + eyes follow a target
// every frame: kid.update(dt, t)  — breathing, blinking, look-at, hair springs
```
Open `index.html` through any static server (ES modules need http, not file://).

## Offline single file
`Do_or_Does_3D_offline.html` — everything (three.js, reveal.js, GSAP, confetti, fonts, code) in one ~1 MB file.
Opens straight from disk in Safari, Files, or HTML-viewer apps, with no internet. Rebuild with
`npm i esbuild three@0.169.0 reveal.js@5.1.0 gsap@3.12.5 canvas-confetti@1.9.3 @fontsource/baloo-2 @fontsource/nunito && node build-offline.mjs ./node_modules`.

## Performance (tablets)
`quality.js` switches iPad/phones to a light mode: MeshStandard instead of MeshPhysical, 30 fps cap,
adaptive resolution, half-res bloom, smaller shadow maps, no glass blur. Static meshes are merged per material,
and each kid is **rigidly skinned** — all parts of one material become one `SkinnedMesh` bound to the rig's bones
(stage scene: 709 → 237 meshes). Force a mode with `?low` or `?high` in the URL.

## Match the questions to the answers (ex. 9)
`match.html` + `match-app.js` + `match-scenes.js` (bus stop, bedroom, homework, cinema, breakfast, stage). Offline file: `Match_Answers_3D_offline.html` — build with `node build-offline.mjs <node_modules> match.html match-app.js Match_Answers_3D_offline.html`.

## Translate the situations: Masha (ex. 11)
`story.html` + `story-app.js` + `story-scenes.js` (film studio, hiking camp, dance party + recast older sets). Offline: `Masha_Story_3D_offline.html` (`node build-offline.mjs <nm> story.html story-app.js Masha_Story_3D_offline.html`).

## May I…? (6b ex. 1)
`may.html` + `may-app.js` + `may-scenes.js` (dining room, hallway, living room; new character: mum). Offline: `May_I_3D_offline.html`.

## Corner shop (6a)
`shop.html` + `shop-app.js` + `shop-scenes.js`. Offline: `Corner_Shop_3D_offline.html`.

## much / many / a lot of
`quant.html` + `quant-app.js` + `quant-scenes.js`. Offline: `Much_Many_3D_offline.html`.

## Shop stock (ex. 8)
`stock.html` + `stock-app.js` + `stock-scenes.js` (funny saleswoman). Offline: `Shop_Stock_3D_offline.html`.

## May I…? part 2 (workbook ex. 9)
`may2.html` + `may2-app.js` + `may2-scenes.js` (classroom, home with snowy window/TV/cake, birthday party, icy lake with a penguin). Offline: `May_I_2_3D_offline.html`.

## may / have to / can (Spotlight 4, ex. 10)
`modal.html` + `modal-app.js` + `modal-scenes.js` (magic uniforms, snowy window, dishes tower, thunderstorm, salt). Offline: `May_HaveTo_Can_3D_offline.html`.

## May I …, please? (Spotlight 4, ex. 11)
`polite.html` + `polite-app.js` + `polite-scenes.js`. Offline: `May_I_Please_3D_offline.html`. Offline builds now map Cyrillic in Baloo 2 headings to Nunito.

## Exercise 13 (Spotlight 4 workbook)
`quiz13.html` + `quiz13-app.js` + `quiz13-scenes.js` (flour rain, jam £1.10, beach with coconuts + puppy + crab, pepper sneeze, cherry pie from the oven + puppy, hot tea). Offline: `Exercise13_3D_offline.html`.

## Supermarket (Spotlight 4 workbook ex. 13, v2)
`market.html` + `market-app.js` + `market-scenes.js`: one big supermarket (grocery, checkout, fruit & veg, bakery, café with samovar), camera flies between departments; answers raised under the chat. Offline: `Supermarket_3D_offline.html`.

## At the Greengrocer's (Spotlight 4 workbook ex. 14)
`grocer.html` + `grocer-app.js` + `grocer-scenes.js`: street stall under a striped awning, greengrocer in a flat cap, hanging dial scale, tiered crates of fruit & veg, cash tin, a cheeky pigeon. The whole dialogue stays on screen; gaps are filled one by one with options right under it. Offline: `Greengrocer_3D_offline.html`.

## Reflexive Pronouns (grammar rule, 3D)
`reflex.html` + `reflex-app.js` + `reflex-scenes.js`: a dance studio whose back wall is a real mirror (every kid has a z-flipped twin copying its bones) and a cut-away dollhouse (garden, bedroom, bathroom with its own mirror, kitchen, living room). Slides: what it is, build-the-word table (self / selves, shelf → shelves), case 1 «себя», him vs himself, case 2 «сам» (✂️ remove -self), sort «себя/сам», the «-ся ≠ -self» trap + verb sort, 7 practice gaps, cheat sheet. Offline: `Reflexive_Pronouns_3D_offline.html`.

## Whose toys are these? (Spotlight 4 workbook, Module 4 ex. 3)
`toys.html` + `toys-app.js` + `toys-scenes.js`: Billy's and Tanya's rooms side by side with look-alike toys (two balls, two trains, two rocking horses, two planes). Dialogue bar on top (A: Whose … is this? B: It's ___.), options Billy's / Tanya's / the trap without 's, buttons to look into each room; on the right answer the owner steps up, the toy comes alive and the owner says "Yes, it's mine!". A wrong owner says "No, it isn't mine!". "Your turn" slide for free dialogue practice. Offline: `Whose_Toys_3D_offline.html`.

## This is a(n) / That is a(n) (Spotlight 4 workbook, Module 4 ex. 2)
`tt.html` + `tt-app.js` + `tt-scenes.js`: a night Toy Museum — a long marble hall with spotlights, a near pedestal next to the guide (THIS: he lays his hand on the exhibit) and a far one at the end of the hall (THAT: he points, a glowing dotted beam runs to it). One short rule slide (This/That with two live demos, a/an by the first sound). Each sentence has two gaps — This/That and a/an; then the exhibit comes alive (doll dances, plane loops the hall, musical box plays with a spinning ballerina, elephant trumpets and sprays water, horse rocks, ball bounces down the hall). Offline: `This_That_3D_offline.html`.

## some / any — Midnight Snack (Spotlight 4 Modular Test 3B, ex. 3)
`sa.html` + `sa-app.js` + `sa-scenes.js`: a night kitchen — Tom in pyjamas, Chef-Bot, the puppy and a mouse. "Circle the correct word": tap some or any and a red marker circles it on a sheet of lined paper. Gags: milk moustache from the glowing fridge, the mouse ate the biscuits, the puppy runs off with the sausages, lemonade fountain, a thirsty plant that blooms after watering, empty chips bowl and a chip on the puppy's nose. Offline: `Some_Any_3D_offline.html`.

## some / any — Robo-Nanny (Spotlight 4 Modular Test 3A, ex. 3)
`sb.html` + `sb-app.js` + `sb-scenes.js`: a sunny day — a beautiful house with a glass wall, a garden with a pool, a rubber duck and butterflies. Mum and Dad drive off for the weekend and Max stays with Robo-Nanny (a robot in a frilly cap and an apron) and Rex the dog. Every task is a short dialogue with portraits; tap some or any and a red marker circles it, then the answer line pops up and a gag plays: the robot pours the milk into Rex's bowl, orange juice splashes its face screen, a sock falls out of the potato sack (the potatoes are in Rex's bed), its tummy door hides only a battery, a pasta avalanche from the pantry, and a detective scanner beam finds the chips crumbs on Rex's nose. Mum and Dad come back at the end. Offline: `Some_Any_A_3D_offline.html`.

## Translate It! (Translator's Corner, ex. 10a)
`gs.html` + `gs-app.js` + `gs-scenes.js`: a neon TV game show. The presenter announces a Russian phrase, the pupil builds the English phrase from word tiles (with traps: bored/boring, excited/exciting, new/news, lessons/homework). Every right answer brings a little 3D scene to life on the turntable (alarm clock, homework with A+, shower, sweeping broom, UFO, boring film with Zzz, campfire, piggy bank, ringing phone, newspaper with fireworks) and the scoreboard counts up. Offline: `Translate_It_3D_offline.html`.

## A Day at Summer Camp (Translator's Corner, ex. 10b — prepositions)
`pp.html` + `pp-app.js` + `pp-scenes.js`: one day of Leo at a summer camp, from sunrise to the stars (the sky, sun and light change on every slide). Pop the balloon with the right preposition (up / to / on / at / in / ✕ no preposition) and it flies into the gap; wrong balloons burst with a hint. Gags: alarm clock and wake up, headphones and dancing, cartoons on TV, jeans swap, walking into the CLUB, the tent pops up, a goal with the puppy, going to bed with Zzz. Offline: `Prepositions_Camp_3D_offline.html`.

## The Magic Mirror (reflexive pronouns, ex. 12)
`mr.html` + `mr-app.js` + `mr-scenes.js`: a theatre stage with a real 3D mirror (three.js Reflector). Put in myself, yourself etc.: tap one of eight mirror-shard buttons; a wrong shard cracks and a hint shows who does the action. 12 little scenes: Max teaches himself the guitar, Jack talks to his reflection, juice, a disco party, Mary talks about herself, chairs pop up, coins rain into a chest, Tom cuts his own hair, a house builds itself brick by brick, letters fly into the mailbox, the kids repair a robot, the Queen herself brings a letter. Offline: `Reflexive_Mirror_3D_offline.html`.

## Sheep or Ship? (Spotlight 6, ex. 5 p. 42 — sounds /iː/ and /ɪ/)
`sh.html` + `sh-app.js` + `sh-scenes.js`: a sunny harbour with a fluffy sheep (long /iː/) on the pier and a little ship (short /ɪ/) on the sea. Rule slide with beef, beat, kit, bit and animated long/short bars; the teacher says each word and the pupil sends it to the sheep or onto the ship (heat, seek, leave, feet / hit, sick, live, fit); minimal pairs with transcriptions; no recorded voice. Offline: `Sheep_or_Ship_3D_offline.html`.

## How to make porridge (Students' Book, ex. 3)
Recorded voice: Kokoro bm_george (British male), embedded offline for the 4 recipe steps on the picture cards A–D and the First/Then/After that/Finally sentences on the reading slide; the bears' bubbles and the task instructions are silent. `pr.html` + `pr-app.js` + `pr-scenes.js`: the Three Bears' log-cabin kitchen. Baby Bear in a chef hat cooks porridge; the pupil taps the picture cards A–D in the right order (B, D, A, C) and each step plays in 3D (water and oats, milk and salt, the stove and a 5-minute timer with steam, honey and "Yummy!" at the table with three bowls). Then a reading slide with First / Then / After that / Finally. Offline: `Porridge_3D_offline.html`.

## Whose is this…? — The Lost & Found Claw (Spotlight 4 workbook, ex. 7)
`wh.html` + `wh-app.js` + `wh-scenes.js`: a school Lost & Found with a big purple claw machine. On each slide (the example "musical box — Mum's" is a task too, then items 1–5 in the book's order) the claw dives, grabs the lost thing and brings it to the chute (cinematic machine shot). The kids tap the owner (portraits rendered from the 3D cast: Mum, Grandpa, Maya, Larry, Lulu, Rose) — the wrong one says "No, it isn't mine!" — then choose the right form (Maya / Maya's / Mayas). The answer appears right under the question, the thing flies out of the prize door to its owner, and the camera follows: Mum's musical box plays with a spinning ballerina, Maya's pencils fountain out, Grandpa puts the jacket on, Larry twirls his T-shirt, Lulu's doll waves with hearts, Rose's ruler makes the machine's lights go wild. Rule slide (Mum + 's = Mum's), device British voice with a 🔊 mute button, final key with score / 6. Offline: `Lost_and_Found_3D_offline.html`.

## Whose Station — translate into English (Spotlight 4 workbook, ex. 6)
`ts.html` + `ts-app.js` + `ts-scenes.js`: a toy-town railway station. For every phrase in the book's order (example "радио дедушки — Grandpa's radio" is a task too, then 1–7) the little steam train brings the thing on its wagon and stops in front of its owner on the platform (Grandpa, Chuckles the monkey, Larry, Lulu, blonde Nanny Shine, Maya, Paco, Grandma). The kids tap word tiles into two word-wagons (ЧЕЙ? → ЧТО?) behind an engine; the wrong order or a missing 's shakes the train with a short hint (В английском наоборот… / Не забудь 's). On the right answer the phrase appears right under the Russian, the thing flies to its owner and the train leaves: Grandpa's radio plays, Chuckles back-flips with his teddy, pencils fountain from Larry's case, Lulu's doll waves, Nanny Shine's musical box opens, Maya's rubber bounces, Paco plays air guitar on the ruler, stars fly out of Grandma's book. Notes: Chuckles' also accepted, rubber = eraser, Granny's. Rule slide (радио дедушки ↔ Grandpa's radio), British device voice with 🔊 toggle, final key with score / 8. Offline: `Whose_Station_3D_offline.html`.

## What's for pudding? — Spotlight on the UK (Spotlight 4, Module 3, p. 53, ex. 1–2)
`What_for_Pudding_3D_offline.html` (sources: `pd-scenes.js`, `pd-app.js`, `pd.html`). A cosy British family dinner on a snowy December evening.
Ex. 1: the book text — tap a sentence to open it large (read first, then 🔊 Listen with word-by-word highlight; RU toggle). Recorded voice: Kokoro, 50% bf_emma + 50% af_heart, embedded offline (sentences, ingredients, pudding names); device voice only as a fallback. + "a dessert / b dinner" — the cloche lifts to reveal the puddings. Then the 7 ingredients from the text.
Ex. 2: for A bread pudding, B jam tart, C lemon meringue, drop at least two ingredients into Mum's mixer (cheese, onion, fish and sausage are funny traps), then "Bake it!" — the bowl flies into the oven and the pudding comes out. Final slide: answer key + "What's your favourite pudding?".

## Present Simple vs Present Continuous — the rule (Spotlight 4, Module 4 grammar)
`tense.html` + `tense-app.js` + `tense-scenes.js` (+ `tense-common.js`: sounds, confetti). One colour per tense everywhere: 🔁 Present Simple = blue, 🔴 Present Continuous = orange with a blinking LIVE dot.
Slides: cover → "She works from 9 to 5 every day" (tap *every day*: the teacher's board lights Mon–Fri while the clock runs 9 → 5, then I/you/we/they work · he/she/it work**s** + signal words) → "George isn't sleeping at the moment" (empty bed, ? → 🎬 cinema) → "He is watching a film with his friends" (cinema with George, Mia and Leo, LIVE sign; am/is/are + -ing) → compare table (✅ ❌ ❓ 🔑) → sort 8 signal words into the two tenses (drag or tap) → cheat sheet with score / 8. Offline: `Present_Simple_vs_Continuous_3D_offline.html` (`node build-offline.mjs <nm> tense.html tense-app.js Present_Simple_vs_Continuous_3D_offline.html`).

## Read and choose (Spotlight 4 workbook, Module 4, ex. 2)
`rc.html` + `rc-app.js` + `tense-scenes.js`. The book's 8 sentences in order with options A / B; the right letter is circled with a red marker like in the book, the answer drops into the gap in its tense colour, the signal words get underlined and a pill names the tense. Scenes: Jim walks along the street while Mon–Fri light up over his head · Chris and Anna do homework · David juggles the ball and scores a GOAL · "Yes, we do!" on the sofa in front of the TV · Tom seals his letter and it flies out of the window · Mark's SUNDAY calendar gets a NEVER stamp (snow and a snowman outside) · Kate in bed and Tom in a sleeping bag, Zzz · the bikes stay locked — the school bus comes. Final: the book's answer table 1–8 + every sentence, score / 8. Offline: `Read_and_Choose_3D_offline.html`.

## Выбери нужное слово — am / is / are at the zoo (Spotlight 4 workbook, p. 63, ex. 4)
`zoo.html` + `zoo-app.js` + `zoo-scenes.js` + `zoo-animals.js` (dolphin, whale, lizard, monkey, giraffe built from swept "loft" bodies with cartoon eyes). One colour per word: **am** purple, **is** blue, **are** orange. The book's six sentences A–F with options 1) am 2) is 3) are; the right number gets the red marker ring, the word drops into the gap. Scenes: lizards sunbathing on a rock (sunglasses + push-ups) · Mia with binoculars at the monkey tree (a monkey on a plank swing holding both ropes) · the whale breaches, spouts and makes a rainbow · three kids laugh as a monkey slips on a banana peel · three dolphins leap and spin · two giraffe calves run a lap round their mum. Rule slide I → am / he·she·it → is / we·you·they → are; final: the book's key A 3, B 1, C 2, D 3, E 3, F 3 + every sentence, score / 6. Offline: `AmIsAre_Zoo_3D_offline.html` (`node build-offline.mjs <nm> zoo.html zoo-app.js AmIsAre_Zoo_3D_offline.html`).

## Look, ask and answer (Spotlight 4, Student's Book 7b, ex. 1)
`look.html` + `look-app.js` + `look-scenes.js` (seal and hippo added to `zoo-animals.js`; `world.portraitDrop` keeps the animals below the sheet on a portrait iPad). One colour per meaning: **now / -ing** orange, **always + verb** blue, **at / in + time** green. Rule slide from the book's box ("Look! She's playing the piano." / "She always plays the piano in the evenings."). Four book pictures in order, each a dialogue "A: What are the … doing? B: They're ___. They always ___ ___ …" filled in three taps: the -ing form → the animals act it out now; the base form after *always* → Mon–Sun light up; *at / in* → the animals act out the time (no clocks). Scenes: seals clap by the pool and catch fish at lunchtime · monkeys bring bananas to their mouths and bite (the banana gets shorter), a basket of fruit lands at 1 o'clock · hippos splash and yawn in the afternoon · dolphins stand up and pass balls in the morning. Wrong taps shake with a short Russian hint. Final: all four dialogues in colour, stars / 4. Offline: `Look_Ask_Answer_3D_offline.html` (`node build-offline.mjs <nm> look.html look-app.js Look_Ask_Answer_3D_offline.html`).
