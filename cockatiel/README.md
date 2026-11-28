# Cockatiel: a 2D motion-graphics presentation

A 13-slide animated field guide to the cockatiel, built entirely in **2D**: SVG, Canvas 2D, CSS and the
Web Animations API. No 3D, no WebGL, no frameworks. The star is a hand-drawn, rigged, chubby cockatiel
([`assets/cockatiel/`](assets/cockatiel/README.md)) that breathes, blinks, follows your pointer,
changes mood and colour, sings and dances.

| | |
|---|---|
| **Open** | `index.html` (needs internet only for Google Fonts), or **`Cockatiel_offline.html`**: one 1 MB file with fonts and code inlined. It opens from disk, the iPad Files app or a USB stick, with no internet. |
| **Navigate** | `←` `→` / space / swipe / mouse wheel / the progress bar · `1`–`9` jump · `Home` `End` · `F` fullscreen |
| **Play** | click any bird to poke it · hover the anatomy labels · pick crest moods & colour morphs · play the whistles · drag the time-of-day slider · tap the fact cards · “Make it party” |

## Slides
1. **Hero:** kinetic title, rotating sun with ring text, parallax layers, pointer-tracking bird
2. **Meet the bird:** spring-in stat cards with counters and line-drawn icons, animated family tree, peeking bird
3. **Anatomy:** 8 callouts with self-drawing leader lines; hovering highlights the matching body part on the rig
4. **Crest mood ring:** live gauge reading the rig's crest spring; 5 moods, auto-tour with progress bar
5. **Outback:** Australia map drawn from coastline coordinates, range texture, waterhole ripples, a flock flying a spline route
6. **Colour morphs:** 7 morphs with animated colour cross-fades, blooming colour discs, rolling letter names
7. **Voice:** Web Audio whistle synthesiser (no samples), radial spectrum ring, waveform ribbon, beak lip-sync
8. **Body language:** five birds performing head-bobbing, heart wings, beak grinding, hissing, fluffing
9. **Diet:** dropping-food bowl illustration, accessible segmented bar (tooltips + table view), “never feed” list
10. **A day in the flock:** 24-hour sky cycle (sun, moon, stars, clouds), scrubbable timeline, bird moods per phase
11. **Life cycle:** self-drawing path with a travelling marker, 7 illustrated stages from egg to golden years
12. **Fun facts:** six flip cards that reveal in sequence
13. **Finale:** waving type, dancing bird, physics confetti of feathers (click anywhere)

## Transitions
Each slide enters with one of five hand-built transitions (`js/transitions.js`):
**feathers** (a painted swoosh band carrying a flurry of canvas-drawn feathers), **iris** (circular
reveal from a focal point plus a shock ring), **wave** (two liquid waves, colour first and then the slide),
**shutter** (staggered colour slats), **zoom** (cinematic blur-push). With `prefers-reduced-motion` they
fall back to a soft fade.

## Files
| file | what |
|---|---|
| `index.html` | slide markup (1920×1080 stage, scaled to fit any screen) |
| `css/deck.css` | design tokens, per-slide themes (`@property`-animated chrome colours), layouts |
| `js/motion.js` | spring physics → CSS `linear()` easing, kinetic-type splitter, declarative entrances (`data-in`) |
| `js/transitions.js` | the five transitions |
| `js/scenes.js` | per-slide motion graphics and interactivity |
| `js/illustrations.js` | hand-drawn life-cycle art (egg, hatchling, pin feathers, fledgling, weaned, moult) + brand mark cut from the rig |
| `js/audio.js` | the cockatiel whistle synthesiser + analyser |
| `js/deck.js` | controller: scaling, navigation, chrome, ambient particles, parallax, loader |
| `assets/cockatiel/` | **the reusable rig**, playground, exported SVG/PNG/sprite assets |
| `tools/build-offline.mjs` | builds `Cockatiel_offline.html` |
| `tools/export-assets.js` | regenerates the SVG/PNG/sprite assets from the rig |

## Performance
Everything that moves is either GPU-composited (transform/opacity) or a small SVG repaint:
- no `backdrop-filter`, blend modes or full-screen filters; cards use opaque gradients
- film grain and vignette are baked into each slide's static background
- colour blobs are rasterised at ¼ size and scaled on the GPU; sun rays are a static SVG that only rotates
- ambient feathers and dust are CSS-animated elements (no per-frame JS)
- the map, the day sky and the life path keep static art and moving parts on separate layers
- entrance animations release their layers when they finish; nothing animates on hidden slides
- the rig writes only changed attributes, and small birds update at half rate

## Typography
Kinetic titles are split by `Motion.split()`. Italic words and words with ligatures (ff, fi, fl…) stay whole, other
words split into letters, and each letter is nudged by its measured kerning offset, so split titles are pixel-identical to
plain text. Nothing is clipped.

## Rebuild
```bash
cd cockatiel
npm i @fontsource-variable/fraunces@5.3.0 @fontsource-variable/manrope@5.3.0
node tools/build-offline.mjs ./node_modules     # → Cockatiel_offline.html
node tools/export-assets.js                     # → assets/cockatiel/{svg,png,sprites}
```

Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) and [Manrope](https://github.com/sharanda/manrope), both SIL Open Font License.
Facts were checked against general avian-care references; the diet split is approximate guidance, not veterinary advice.
