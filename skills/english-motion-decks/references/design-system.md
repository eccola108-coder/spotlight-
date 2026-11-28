# Design system & quality bar

The cockatiel deck (`assets/example/cockatiel/`) is the reference for "how good is good enough". The user judged it
"very good" only after these were right; each item below comes from real feedback on it.

## Contents
1. Quality bar (what the user notices)
2. Stage & layout grid
3. Themes and colour
4. Typography
5. Entrances (`data-in`)
6. Transitions
7. Illustrations
8. Performance rules
9. Anti-patterns

---

## 1. Quality bar
- **Design "on top"**: every slide has a clear focal point (mascot or a big visual), one title, little text, generous space.
  It should look like a premium motion-graphics piece, not a template.
- **Motion everywhere, but purposeful**: entrances are staggered and spring-based, the mascot is always alive (breathing,
  blinking, looking around), each slide has at least one motion-graphics element that *explains* something (a line that
  draws, a counter, a gauge, a map route, a timeline that grows).
- **Everything hand-drawn in one style** (see §7). Generic line icons next to a lush mascot look "low quality".
- **No lag** (§8). The user notices stutter immediately, especially on an iPad.
- **No clipped or broken type** (§4).
- **Restraint with decoration**: the user asked to remove pulsing red anchor dots on leader lines; small decorations
  that do not carry meaning read as noise.

## 2. Stage & layout grid
- The stage is 1920×1080, scaled to fit (`engine/deck.js`). Position blocks with `class="abs"` and inline
  `left/top/width` in stage pixels.
- Side margins 140px. Eyebrow + title start at `top:112–130px`. The top chrome bar covers y < ~90, the bottom progress
  bar covers y > ~985: keep text out of both (`check_deck.js` warns).
- Typical split: copy column `left:140 width:≤900`, visual column from x≈1000–1180. Mascot 380–560px wide.
- A full-bleed background element extends beyond the stage on wide screens: give it `left:-3000px;width:7920px` (like
  `.slide__bg`) so letterbox areas are filled.
- Slide skeleton:
  ```html
  <section class="slide" id="s-name" data-theme="mint" data-transition="iris" data-origin="1440,560" data-title="Short name">
    <div class="slide__bg"></div>
    <div class="blob" style="--c:var(--b1);left:-300px;top:-400px;--s:1300px"></div>   <!-- 2–3 soft colour blobs -->
    …content…
  </section>
  ```
  `data-title` appears in the progress-bar tooltip. Each `id` can have a scene in `scenes.js`.

## 3. Themes and colour
Built-in themes (each sets `--bg --b1 --b2 --b3 --ink --muted --accent`, cards adapt automatically):
`sun` · `mint` · `peach` · `dusk`(dark) · `outback` · `lilac` · `night`(dark) · `blush` · `fresh` · `sky` · `cream` · `candy` · `finale`.
- Change theme on (almost) every slide: it gives the deck rhythm, and the chrome recolours smoothly.
- Use one or two dark slides (`dusk`, `night`) for contrast moments (a "voice"/"night"/"space" topic).
- Add a topic theme in `slides.css` when it helps (e.g. `bamboo`). Keep `--ink` contrast ≥ 7:1 on `--bg`.
- Charts: follow the dataviz rules if a dataviz skill is available (validated palette, legend, table view, tooltips).
  For a part-to-whole, prefer a tall segmented bar to a donut.

## 4. Typography
- Fonts: **Fraunces** (display, variable: `SOFT 100`, `WONK 1` for italics) + **Manrope** (body). For young learners a
  rounder body face is fine (e.g. Nunito); the offline builder embeds any family that exists as
  `@fontsource-variable/<family>`.
- Scale: `.display` 200–230px (hero/finale only) · `.title` 112px (`.title--md` 96px) · `.lead` 30px · body text
  20–26px · eyebrow 19px uppercase tracked.
- Title pattern: plain words + one *italic accent* word in `<em>` ("Born in the *Outback*").
- Kinetic type: `data-in="chars"` on titles, `data-in="words"` on taglines. `Motion.split()` keeps italic words and
  ligature words (ff, fi, fl, ft, Th) whole, preserves measured kerning and never clips glyphs. Don't add
  `overflow:hidden` masks around letters: they cut italic swashes and descenders (this bug was reported).
- Keep titles to 1–2 lines; let long titles drop to `.title--md`.

## 5. Entrances (`data-in`, handled by `engine/motion.js`)
| value | use for |
|---|---|
| `chars` | titles (letter-by-letter spring) |
| `words` | taglines, short sentences |
| `up` | paragraphs, card groups |
| `left` / `right` | eyebrows, side columns, lists |
| `pop` | discs, badges, mascots |
| `drop` | the hero mascot falling onto its branch |
| `tilt` | cards in a grid |
| `blur`, `fade` | backgrounds, quiet extras |
`data-d` = delay in seconds (stagger by 0.08–0.15), `data-dur` = optional duration in ms. Strokes with `data-draw`
draw themselves; numbers with `data-count="80"` count up.

## 6. Transitions (`data-transition` on the *incoming* slide)
`feathers` (painted swoosh band + flurry; pick the motif per deck with `DeckConfig.flurry = 'feather'|'leaf'|'petal'|'snow'|'star'|'heart'`
and `DeckConfig.flurryColors`, never by editing the engine),
`iris` (circle reveal from `data-origin="x,y"`, aim it at the focal point), `wave` (liquid wave), `shutter` (colour
slats), `zoom` (cinematic push). Vary them; never the same one twice in a row. Reduced-motion users get a fade.

## 7. Illustrations
Every picture in the deck (vocabulary art, timeline badges, icons for big moments, the logo) is drawn in the mascot's
style, so the deck reads as one world:
- outline `#57546A`, 3–4.5px at a 200–500px viewBox, round joins;
- radial-gradient body shading (light top-left → dark bottom-right), a white highlight ellipse, soft ground shadow;
- chubby, rounded proportions; big dark eyes with two white glints; pink/orange blush where it fits;
- subtle idle motion (CSS `wob`/`twinkle` keyframes on SVG groups, see `example/cockatiel/js/illustrations.js`);
- small line icons (36–64px) are fine inside UI chips and fact rows, but never as the main picture of a slide.
- keep the deck's illustrations in one `art.js` (`window.Art = { bamboo: () => svg, … }`) and place them with
  `<span class="pic" data-art="bamboo">` placeholders filled at load; it keeps `index.html` readable and lets slides reuse art.
- The brand mark, favicon and loader use the mascot itself (static build, head-and-shoulders viewBox).

## 8. Performance rules (the deck must stay smooth on an iPad)
- No `backdrop-filter`, no `mix-blend-mode`, no animated full-screen layers or filters. Cards use opaque gradients
  (`--card-bg`).
- Film grain and vignette are part of `.slide__bg` (static). Blobs are drawn at ¼ size and scaled on the GPU.
- Animate only `transform`/`opacity` on HTML; keep moving SVG parts in their own small `<svg>` layer with
  `will-change: transform` (e.g. map flock over a static map; sun/moon/clouds over a static landscape).
- Don't use `filter: drop-shadow()` on things that move every frame; paint a soft halo circle instead.
- Canvases: size with `Kit.fitCanvas(cv, cap)` (cap 1.25–1.5 for soft visuals), skip drawing when nothing changed.
- Scenes: write DOM only when a value changes; do per-frame work in `frame(t, dt)` only for visible slides (the deck
  already calls it only for live slides).
- Measure with `node tools/check_deck.js <deck> --fps` (software rendering: 16.7ms is perfect, < 35ms is fine).

## 9. Anti-patterns (each one was reported by the user)
- Clipped italic letters / broken ligatures in kinetic titles.
- Simple line-art icons used as stage illustrations ("very low quality svgs").
- A crude placeholder logo ("title, logo very low quality").
- A mascot standing on a short stick floating in the air where a real branch belongs: put it on a branch that connects
  to a tree or runs off-screen, with the tail behind the branch (`perch="tree"`).
- Decorative pulsing dots on leader lines.
- Laggy slides from glass blur, blend modes and full-screen canvases.
- Text running into cards, the chrome bar, or under the mascot (run `check_deck.js`).
