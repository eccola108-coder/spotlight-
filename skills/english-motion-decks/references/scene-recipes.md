# Scene recipes

A catalogue of slide types that worked, with where to find working code. Paths are relative to
`assets/example/cockatiel/` (the full cockatiel deck) unless they start with `engine/`. Read only the recipe you need.

## Contents
- Topic slides: hero · stats + family tree · labelled anatomy · state switcher with gauge · map with a flying flock ·
  variant carousel · audio + visualiser · behaviour cards · data + illustration · 24-hour cycle · timeline path ·
  flip facts · finale
- Lesson slides: lead-in question · vocabulary · grammar pattern · quiz · word order · dialogue · recap
- Choosing a narrative

---

## Topic slides

**Hero** (`index.html` #s-hero, `js/scenes.js` §1). Kinetic `.display` title (`data-in="chars"`), italic `.tagline`
(`words`), sun disc + rotating ray SVG + rotating ring text (`<textPath>`), the mascot dropping onto a long branch
(`perch="tree"`, `data-in="drop"`, `track`), parallax layers (`class="parallax" data-depth="0.6–1.4"`), floating
feathers (`.floaty`). Scene: a chirp after the drop, then a small action every ~4s.

**Stats + family tree** (#s-meet, §2). 2×2 `.stat` cards with line icons that draw (`data-draw`) and counters
(`data-count`); a card with a vertical list whose connector line draws (`Motion.draw`); a mascot peeking up from the
bottom edge (WAAPI translate with a spring).

**Labelled anatomy** (#s-anatomy, §3, now `Kit.leaders`). Mascot centre, 6–8 `.callout`s left/right with
`data-anchor="x,y"` in the mascot's viewBox units and `data-part` for `highlight()`. In the scene:
`this.items = Kit.leaders($('#lines'), $$('.callout', slide), { el: mascot, left, top, width, viewW: 500 })` in
`init`, `this.items.enter(slide)` in `enter`. Lines draw in, then a tour highlights each part until someone hovers.
No decorative dots at the line ends.

**State switcher with a live gauge** (#s-mood, §4). Chips switch the mascot's mood; a gauge (SVG arcs around the head)
reads the rig's spring every frame (`bird._s.crest.v`) so the needle moves with the actual crest. Auto-tours with a
progress bar until clicked. Description text swaps with a blur cross-fade. Works for any "the X shows the Y" idea
(ears show mood, tail shows excitement, thermometer shows weather…).

**Map with a flying flock** (#s-outback, §5). Coastline from lon/lat points → projection → `Kit.smoothPath` (closed);
a range texture = dot `<pattern>` clipped to land and masked by a radial gradient; waterhole ripples; cities with halo
labels (`paint-order: stroke`); compass + scale bar; mini mascots fly a closed spline (`getPointAtLength`), flapping
by `scaleY`. Static map in one `<svg>`, moving parts in a second overlay `<svg class="map-fx">`. Verify geography:
use real coordinates for coasts and places. Stay politically neutral in a classroom: draw only the region the slide is
about and leave out disputed territories rather than assigning them to a country.

**Variant carousel** (#s-morphs, §6). A rail of mini mascots (one per palette) + a big mascot that cross-fades palette
(`setMorph(name, 900)`), a colour disc blooming behind it (clip-path circle), and the variant name rolling letter by
letter (`Motion.split` on a node appended first). Auto-cycles every ~4s until a click.

**Audio + visualiser** (#s-voice, §7, `js/audio.js`). Web Audio synthesis (no files), an analyser feeding a radial
spectrum ring and a waveform ribbon (canvases capped with `fitCanvas(cv, 1.25–1.5)`), the mascot's mouth lip-synced
via `setAudioLevel(level * 5)` in `singing` mood. For lessons, `engine/sfx.js` also offers `Sfx.speak(text)`.

**Behaviour cards** (#s-body, §8). Five cards, each with a small mascot (`perch="none"`) looping one action every
~3.3s (bob, heartWings, grind, hiss, shake) + tag, title, one sentence.

**Data + illustration** (#s-diet, §9). An illustrated bowl where items drop in with bounce keyframes (a unit picture,
decorative) + the precise chart: a tall segmented bar with legend, hover/focus tooltips and a "View as table" toggle;
a "never" list with strikes that draw through the words only.

**24-hour cycle** (#s-day, §10). Layered sky: gradient vars updated only when colours change; sun/moon/clouds as
composited divs on an arc; stars in twinkling layers; a static day landscape plus a night copy faded by opacity; the
mascot on `perch="tree"` whose branch colours are relit via `--ck-perch*` vars; a draggable timeline (also arrow keys)
that drives the clock, phase label and the mascot's mood.

**Timeline path** (#s-life, §11, art in `js/illustrations.js`). A wavy `Kit.smoothPath` drawn over ~3s with a glowing
marker; nodes (`.node` with `.badge`, `.when`, `h4`, `p`) pop when the line reaches them. Badge art is hand-drawn in the
mascot's style (egg in nest, hatchling, chick, fledgling…), each with a gentle idle loop; the last badge holds a live
mini mascot.

**Flip facts** (#s-facts, §12, `Kit.flip`). 3×2 `.flip` cards: dark front with a teaser question and big faint number,
light back with the fact. They auto-reveal one by one on enter; tap to flip back.

**Finale** (#s-finale, §13, `Kit.confetti`). Waving letters (`.fin-title .c` keyframes), dancing mascot, confetti
bursts on enter, on a button and on any click; "Back to start" with `data-go="0"`.

---

## Lesson slides (`engine/lesson-kit.js`, styles in `engine/deck.css` "LESSON KIT")

**Lead-in question**. Hero-style slide with a big question ("Have you ever seen a panda?") and the mascot looking
at the audience (`track`). Gets students talking before any new language.

**Vocabulary** — `.vocab-grid` (`--cols:3|4`) of `<button class="vocab" data-say="bamboo">` cards: `.pic` (hand-drawn
SVG in the mascot style), `.word`, optional `.ipa` (British IPA) and `.tr` (translation, only if the user wants one).
Tapping speaks the word (`Sfx.speak`, en-GB voice) and the mascot chirps. 4–8 words per slide; split bigger sets.

**Grammar pattern** — `.pattern` with colour-coded `.part`s (`--pc` colour, `<small>` label under each part) joined by
`.plus`; then 2–3 `.example` sentences with `<mark style="--pc:…">` on the target form. One rule per slide. Show,
don't lecture: pattern first, examples second, one short note at most.

**Quiz** — `<div class="quiz" data-cols="2|3" data-quiz='[{"q":"Pandas eat ___.","opts":["bamboo","fish","rice"],"a":0,"why":"Bamboo is 99% of their food."}]'>`.
`___` becomes a gap that fills in after answering; right/wrong colours, sounds, mascot reactions (hearts + bob, or a
shake), progress dots, score screen with "Play again" and a dance on a perfect score. 3–6 questions per quiz slide.
Escape apostrophes in the JSON as `&#39;` or use typographic ’.

**Word order** — `<div class="builder" data-answer="Pandas live in China." data-hint="Start with Pandas"></div>`.
Shuffled word tiles; tap to move; Check speaks the sentence when correct. One sentence per builder; use 2 builders
side by side or on consecutive slides for more.

**Dialogue** (build from patterns): two speech bubbles (cards with a tail) appearing one after another, each with a
speaker button calling `Sfx.speak(line)`; the mascot `chirp`s on its lines.

**Recap** — 3–4 checkmarked takeaways ("Now I can…"), the key words as chips, and the mascot celebrating.

---

## Choosing a narrative
- **Topic deck (8–13 slides)**: hook (hero) → who/what (stats) → how it looks/works (anatomy or diagram) → where
  (map) → variety (carousel) → behaviour/sound → daily life or process (cycle/timeline) → fun facts → finale.
- **Lesson deck (8–12 slides)**: hero → lead-in question → vocabulary (1–2 slides) → topic content using the words →
  grammar pattern → practice (quiz, word order) → speaking task (a question to discuss in pairs) → recap → finale.
- **Both**: a topic deck with a vocabulary slide early, the words reused on later slides, and a quiz before the finale.
Pick the 1–2 most visual recipes for the topic rather than using all of them; every slide still needs a moving
"explaining" element.
