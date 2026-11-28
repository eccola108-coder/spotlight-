# chubby-cockatiel: a rigged 2D cockatiel

A hand-built, fully rigged **SVG cockatiel** with procedural animation. Pure SVG and vanilla JS,
with no dependencies, no canvas, no WebGL and no 3D. One file (`cockatiel-rig.js`, ~45 KB) gives you a
`<chubby-cockatiel>` web component you can drop into any page, plus a Node-side generator for static SVG.

![contact sheet](cockatiel-sheet.png)

## Quick start
```html
<script src="cockatiel-rig.js"></script>
<chubby-cockatiel morph="normal" mood="happy" track style="width:320px"></chubby-cockatiel>
```
Open **`playground.html`** to try every morph, mood and action, and to download the current pose as SVG or PNG.

## Attributes
| attribute | values | |
|---|---|---|
| `morph`  | `normal` `lutino` `pearl` `pied` `cinnamon` `whiteface` `albino` | colour mutation; changes cross-fade smoothly |
| `mood`   | `calm` `happy` `alert` `curious` `angry` `sleepy` `love` `singing` | crest angle, eyes, lids, puff, blush, particles |
| `perch`  | `branch` (default) · `tree` · `none` · `bare` | short perch · long eucalyptus limb with leaves and gumnuts (overflows the box; the tail hangs behind it) · soft ground shadow · nothing |
| `track`  | boolean | head, eyes and crest follow the pointer (2.5D head-turn) |
| `idle`   | `full` (default) · `low` · `none` | amount of idle life: saccades, head tilts, breathing |
| `paused` | boolean | freezes the update loop, which saves CPU for off-screen birds |

## Methods
```js
const bird = document.querySelector('chubby-cockatiel');
bird.setMood('alert');            // springs into the mood, with crest overshoot
bird.setMorph('lutino', 900);     // animated colour morph (ms)
bird.chirp(); bird.bob(2); bird.dance(3); bird.heartWings(); bird.flap(); bird.hop();
bird.shake(); bird.grind(); bird.hiss(); bird.wave(); bird.poke();
bird.lookAt(0.5, -0.2);           // -1..1, or lookAt(null) to release
bird.emit('heart', 5);            // heart · note · sparkle · z · feather · puff
bird.setAudioLevel(0.7);          // lip-sync: drive the beak from audio (0..1) in 'singing' mood
bird.highlight('crest');          // glow a part: crest · eye · cheek · beak · wingbar · primaries · tail · feet · belly
bird.toSVG();                     // standalone SVG of the exact current frame (colours baked in)
await bird.toPNG(1024);           // PNG data URL of the current frame
bird.paused = true; bird.step(1/30);  // manual, frame-exact stepping (sprite export)
```
Clicking a bird calls `poke()` and dispatches a bubbling `cockatiel-poke` event.

## The rig
```
root ─┬─ tail (sway, follow-through)
      ├─ perch / shadow
      ├─ feet (stay planted; stretch on hop)
      └─ upper (breathing, squash & stretch, puff, sway — pivot at the feet)
           ├─ body ─ belly, chest scallops, rim light, neck occlusion
           ├─ wingL / wingR (shoulder pivots; heart-wings, flap, wave)
           └─ head (tilt + turn)
                ├─ crest[0..5] (per-feather springs, mood angle, foreshortening, lag on head turns)
                ├─ face (parallax shift by head turn = fake 3/4 view)
                ├─ cheekL / cheekR (blush pulse, perspective squash)
                ├─ eyeL / eyeR ─ open (blink, glints, angry lids) · happy ^^ · closed ‿
                └─ beak ─ upper / lower mandible + mouth (open, grind, lip-sync)
fx (particles in bird space)
```
Every channel is a critically damped spring. Moods set spring targets and actions add short-lived
offsets on top, so everything blends: a bird can dance while angry, blink while singing, and so on.
One shared `requestAnimationFrame` ticker drives every bird on the page. Attributes are only written when their value
changes, birds drawn smaller than 210 px update at half rate, and `paused` birds cost nothing.
Perch colours are CSS variables too (`--ck-perch`, `--ck-perchLight`, `--ck-perchDark`, `--ck-leaf`, `--ck-leafDark`), so a
scene can relight the branch, as the day/night slide does.

## Ready-made assets
| folder | contents |
|---|---|
| `svg/` | `cockatiel-<morph>.svg`, `-noperch.svg` and `-branch.svg` (on the long eucalyptus limb): static, resolution-independent, colours baked in |
| `png/morphs/` | 1024 px transparent PNG of every colour morph |
| `png/moods/` | 1024 px transparent PNG of every mood (normal grey) |
| `sprites/` | frame-exact sprite sheets for game engines: `dance` (24 f @ 12 fps), `bob` (18 f), `flap` (12 f), `chirp` (6 f @ 15 fps), each with a JSON file (`frames`, `fps`, `cols`, `rows`, `frameWidth`, `frameHeight`) |
| `cockatiel-sheet.png` | contact sheet of all morphs and moods |

Regenerate everything with `node tools/export-assets.js` from the `cockatiel/` folder (Node + Playwright).

## Static SVG from Node
```js
const { build, PALETTES, EXPORT_VIEWBOX } = require('./cockatiel-rig.js');
const svg = build({ palette: 'pearl', perch: 'none', viewBox: EXPORT_VIEWBOX, width: 580 });
// or a custom palette: build({ palette: { ...PALETTES.normal, face: '#FFB3C7' } })
```

## Credits & licence
Original artwork, rig and code made for the *spotlight-* project. Free to reuse and modify in your own
projects; a credit line ("chubby-cockatiel rig") is appreciated but not required.
