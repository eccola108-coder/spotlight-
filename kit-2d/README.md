# kit-2d: reusable 2D motion kit for lesson decks

The 2D art, character rig, presentation engine and saved voice clips from the
*Hungry or Thirsty?* deck. Everything is plain SVG + JavaScript (no 3D, no build step), so you can
reuse it in another lesson by adding `<script>` tags. Open **`gallery.html`** to see every asset,
try every pose, mood and action, and hear every voice clip.

```
kit-2d/
├── art/
│   ├── food-drinks.js     Art2D: 12 kawaii food & drink illustrations with animatable parts
│   ├── characters.js      Art2D.character('panda' | 'chef' | 'bear' | 'bunny'): rigged characters
│   └── svg/               every item and character exported as a standalone .svg (28 files)
├── rig2d.js               Rig2D: puppet controller (poses, moods, lip-sync, actions)
├── stage2d.js             Stage2D / Deck / Transitions / Voice / Sfx / Confetti / Burst
├── voice/elliot/          30 ElevenLabs "Elliot" clips + word timings (manifest.json, clips.js)
├── vendor/                GSAP 3.13 + plugins, Fredoka & Nunito fonts (woff2): works offline
├── tools/export-svg.mjs   regenerates art/svg/ from the JS sources
└── gallery.html           art gallery + rig playground + voice library
```

## Art: `Art2D`
Items: `water, orange-juice, lemonade, cola, tea, chocolate, cake, salad, cheese, yogurt, plate, empty-glass`.
```js
Art2D.installDefs();                       // once per page (shared gradients)
el.innerHTML = Art2D.svg('cake');          // standalone <svg> for HTML
g.innerHTML  = Art2D.item('tea', { face: false });   // <g> for use inside your own <svg> (box 0 0 200 220)
Art2D.idle(el);        // living loop: bob, blink, steam (DrawSVG), bubbles, flame, shine, waves
Art2D.react(el);       // squash & stretch + item-specific effect (fizz, steam puff, flame flare)
Art2D.bite(el, 0..2);  // take bites out of cake / chocolate / cheese / salad (SVG mask)
Art2D.sip(el, 0..1);   // set the liquid level of a drink
```
Animatable parts carry classes: `.k-eye .k-mouth .k-bubble .k-steam .k-flame .k-wave .k-level .k-bite .k-shine .k-slice …`

## Characters: `Art2D.character()` + `Rig2D`
Four characters share one rig: **Pom the panda** (`'panda'`, napkin bib), **Chef Kenta** (`'chef'`, a Japanese sushi chef with a kappōgi coat,
apron and hachimaki headband whose knot tails are rigged as the springy "ears"), **Bobo the bear** (`'bear'`) and
**Benny the bunny** (`'bunny'`). Each has a two-bone arm
rig (shoulder → elbow → hand slot) whose outline and fill sit on separate layers, so the elbow shows no seam.
They also have ear springs, morphing mouth shapes, and a face that can turn left or right.
```js
g.innerHTML = Art2D.character('bear');            // box 0 0 400 600, feet at y≈585
const bobo = new Rig2D(g.firstElementChild);
bobo.idle();                                      // breathing, blinking, ear sway, glances
bobo.pose('drinkUp');   // rest wave waveL hungry cheer give giveL reach reachR drinkUp(R) eatUp(R) think fan point(L) present shrug
bobo.mood('thirsty');   // happy hungry thirsty delight sad surprised neutral (tongue, sweat drop, drool, star eyes…)
bobo.hop(); bobo.wave(3, 'l'); bobo.rumble(); bobo.cheer(); bobo.chomp(3); bobo.gulp(3); bobo.nod(); bobo.shake(); bobo.turn(-1);
bobo.slot('l');         // <g> at the left hand, for props
await Voice.play('q-hungry', bobo, { rate: .97 });  // lip-sync from ElevenLabs word timings
```

## Engine: `stage2d.js`
- `Stage2D.fit(stage, 1920, 1080)`: letterboxed scaling. `Stage2D.toStage(x, y)` / `rectOf(el)` convert to stage coordinates.
- `new Deck({ stage, slides:[{ id, enter(el), leave(el), transition:{ kind, badge } }] })`: keyboard, buttons and `deck.go(i)`.
- `Transitions.run(kind, opts, midFn)`: `liquid` (wavy fill with bubbles), `bubbles` (circle burst), `stripes` (diagonal panels), `iris` (circle wipe with a ring). Each can show a spinning badge illustration at its midpoint.
- `Voice.register(window.CLIPS)`, `Voice.play(id, rig?, { rate })`: a rate other than 1 also shifts the pitch, so one recording can give two characters different voices. When audio is blocked the line is mimed with the same timing.
- `Sfx.*`: synthesised sounds (no files): pop click ding buzz whoosh swoosh sparkle chomp gulp slurp rumble drum tick tada bubble boing.
- `Confetti.burst(x, y)` / `Confetti.rain(ms)`: canvas confetti in five shapes (rect, circle, star, heart, ribbon). `Burst.at(layer, x, y, 'stars'|'hearts'|'bubbles'|'crumbs')`.

## Voice library: `voice/elliot/`
ElevenLabs voice **"Elliot – Light & Professional"** (`voice_id 8gNL8wXI7PQOc82yBLOg`, model `eleven_multilingual_v2`).
These were generated once and saved here, so reusing them costs no more credits. `manifest.json` stores the text and
per-word `[word, start, end]` timings (from ElevenLabs alignment) for every clip.

| id | text |
|---|---|
| `drinks` `food` `hungry` `thirsty` `water` `orange-juice` `tea` `lemonade` `cola` `chocolate` `cake` `salad` `cheese` | single words |
| `q-hungry` / `q-thirsty` | Are you hungry? / Are you thirsty? |
| `a-not-hungry` / `a-not-thirsty` | No, I'm not. I'm thirsty. / No, I'm not. I'm hungry. |
| `a-yes` | Yes, I am. |
| `here-water` … `here-cheese` (9) | Here is some water / orange juice / tea / lemonade / cola / chocolate / cake / salad / cheese. |
| `talk` `thanks` `well-done` | Talk to your classmate! / Thank you! / Well done! |

## Credits & licences
- **GSAP 3.13** + MorphSVG, DrawSVG, MotionPath, SplitText, CustomEase and Physics2D plugins © GreenSock/Webflow. Free under the GSAP Standard "No Charge" licence (<https://gsap.com/standard-license>).
- **Fredoka** (Milena Brandão) and **Nunito** (Vernon Adams): SIL Open Font License, via `@fontsource`.
- Voice: **ElevenLabs**, voice "Elliot".
- All illustrations, characters, rig, engine and sound effects were made for this repository.
