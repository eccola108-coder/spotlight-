# Dodo Island: 2D motion demo (layout and style test)

A 5-slide demo to judge the look before building real lessons. Pure 2D SVG, with no three.js and no libraries.

| file | what |
|---|---|
| `Dodo_Island_demo_offline.html` | **open this one**: a single file that works offline on an iPad (fonts and rig inlined) |
| `index.html` | deck source: world, transitions, slides, word game, hatch finale |
| `dodo.js` | **reusable rig**: `<chubby-dodo>` web component |
| `fonts/` | Bricolage Grotesque (display) and Fredoka (UI), woff2 |
| `build-offline.mjs` | `node build-offline.mjs` rebuilds the offline file |

## Rig API (`dodo.js`)
```html
<chubby-dodo mood="happy" morph="classic|sunset|mint|chick" pokeable></chubby-dodo>
```
```js
d.setMood('calm|happy|alert|curious|angry|sleepy|love|sad');
d.hop(); d.wave(); d.dance(3); d.cheer(); d.shake(); d.nod(); d.think(); d.flap(); d.walk(2); d.poke();
d.lookAt(x, y)   // -1..1, null = follow finger / idle saccades
d.talk(sec)      // procedural lip flap
d.setAudioLevel(v) // 0..1 for real lip sync from an audio analyser
d.emit('heart|star|note|dot|poof', n);
ChubbyDodo.tick(dt, t) // once per frame (or ChubbyDodo.autoTick())
```
Spring physics on every channel, an 8-mood table, random blinks (some double), pointer tracking,
breathing and sway, and crest and tail follow-through.

Deck: one continuous parallax island that the camera travels across between slides. There are four transitions
(leaves, blob, wave, bubbles), letter-drop kinetic type, a 2D card flip, an arc-flight letter game and an egg-hatch finale.
Open a slide directly with `?s=3`.
