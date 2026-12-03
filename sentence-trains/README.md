# Some or Any? — Sentence Trains

A 2D lesson game for the Spotlight exercise *“She has got some/any potatoes…”* (sentences 1–10; 1 is the book's worked example *I have got some rice.*).
Three trains: **＋** orange (positive → *some*), **−** blue (negative → *any*), **?** green (question → *any*).
The child drags each sentence ticket to the right train, then loads the word crates into the wagons
in order and chooses **some** or **any**. When all crates are loaded, the sentence is read aloud (ElevenLabs, voice *Elliot*) while each wagon lights up with its word, then the full train leaves the station (train noises are kept very quiet).

Everything is hand-made vector art (SVG) driven by code. No 3D, no images, no libraries.

## Files
| file | what |
|---|---|
| `index.html` | the deck: title → rule → 10 sentence trains → departures board |
| `Some_Any_Trains_offline.html` | **one file, works with no internet** (kit + fonts inlined), for iPad Files / Safari |
| `audio/s01.mp3 … s10.mp3` | the ten sentences read by ElevenLabs voice *Elliot* (file number = book number) |
| `trainkit.js` | **TrainKit**: the reusable rigged art + motion kit (see API below) |
| `gallery.html` | rig playground: every loco action, expression, driver move, food icon |
| `assets/svg/*.svg`, `assets/png/*.png` | every drawing exported as standalone SVG and transparent PNG @2x |
| `tools/export-assets.js` | re-exports `assets/` (Playwright + Chromium) |
| `build-offline.mjs` | rebuilds the offline file |

## How the lesson plays
1. **Title**: three trains loop past with food cargo. *All aboard!*
2. **Rule**: `+ some`, `− any`, `? any` with three example trains.
3. **Sentences 1–10** in a new random order every time, arranged so that the next sentence always goes to a different train than the one before (the progress tickets show the book numbers). Each has two steps:
   - **Sort**: drag the ticket (or tap a track) to the + / − / ? train. A wrong train shakes its head
     and the key words (*has got*, *haven’t*, *Have…?*) light up with a hint.
   - **Build**: the train takes the ticket (it flies into the cab, so the sentence is no longer visible), moves to the platform and five empty wagons roll in and couple.
     Drag the word crates into wagons 1–5. There is one extra crate (*some* or *any*), so the child has to choose.
     A wrong choice gets a hint from the train. A finished train whistles, lights up its words one by one and leaves.
   - Stars: 3 minus mistakes (minimum 1). The 💡 button shows the right train or the next crate.
4. **Departures board**: all ten sentences on a split-flap board, grouped by train.

Controls: ‹ › buttons, arrow keys, progress tickets (jump), sound on/off, full screen.
`index.html?slide=N` opens slide N (0 = title, 1 = rule, 2–11 = the sentences in the shuffled order, 12 = board).
Gestures that zoom, scroll or open menus are blocked, so it works well on an iPad.

## Speed on tablets
- The still scenery is painted once (`TK.mountScenery`); clouds, sun, balloon, windmill and birds are separate
  layers moved by the browser's compositor, so the landscape is never repainted while playing.
- Rails and the platform live in their own layers; trains off-screen are not redrawn; SVG attributes are only
  written when they change (`TK.sa`); no live blur under the panels; particle canvases are capped in resolution.
- If the device can't keep ~45 fps, the animation loop drops to 30 fps automatically. Force it with `?fps=30` (or `?fps=60`).

## TrainKit API (`trainkit.js`, global `TrainKit`)
Every factory returns `{ root: <g>, update(dt, t), … }`. Append `root` to an `<svg>`, then call `update` every frame
(`TrainKit.Ticker.add((dt, t) => thing.update(dt, t))`).

```js
const TK = TrainKit;
// Locomotive: 372×245, faces right, y = 0 is the rail top. type: 'plus' | 'minus' | 'question'
const loco = TK.createLoco({ type: 'question' });   // driver: bunny / fox / owl by type (or { driver: 'fox' | false })
svg.append(loco.root);
loco.x = 300;                 // move it: wheels, rods and chuffs follow the distance travelled
loco.expr('grin', 1.5);       // smile | grin | oh | worry | go   (optional hold seconds)
loco.lookAt(x, y);            // eyes follow a point in svg units; lookAt(null) = wander
loco.whistle(); loco.hop(); loco.shake(); loco.bump(); loco.pulseBadge();
loco.driver.wave(); loco.driver.cheer(); loco.driver.nod(); loco.driver.shake();
loco.onPuff  = (x, y, power, kind) => fx.steam(x, y);   // steam hook (stage coords)
loco.onChuff = power => TK.Sound.chuff(power);

const wagon = TK.createWagon({ type: 'plus', width: 180, label: 1 });  // slot: idle|hover|special|hint|filled
const crate = TK.createCrate({ text: 'some', special: true });         // origin bottom-centre
wagon.cargo.append(crate.root); wagon.setSlot('filled');

TK.createTrack({ from, to }); TK.createSignpost({ type, word: 'any' });
TK.createPlatform({ width, height, lamps: [x1, x2] });
TK.mountScenery(host, beforeEl); // fast: static picture + composited sprites
TK.createScenery();             // sky, sun with a face, clouds, mountains, balloon, windmill, town, trees, birds
TK.createFood('cheese');        // rice potatoes fruit pasta cheese vegetables sausages meat juice popcorn
TK.foodSVG('juice', 120, { badge: 'yes' | 'no' | 'ask' });   // standalone <svg> for HTML

const fx = TK.createFX(canvas); fx.resize(cssScale);  // steam, sparks, confetti, burst, dust, ring
TK.Sound.trainLevel = .1;   // 0…1 volume of whistle/whoosh/clank; chuffs use its square
const buf = await TK.Sound.load('audio/s01.mp3'); TK.Sound.play(buf);   // voice lines (respects mute)
TK.Sound.whistle(); TK.Sound.chuff(.5);               // + ding correct boing clank thunk pop pick whoosh tick stamp fanfare
await TK.tween({ dur: .6, ease: TK.Ease.outBack, update: k => {}, scope });
const scope = new TK.Scope(); scope.kill();           // cancel every tween/ticker of a scene
```
Palettes: `TK.PALETTES.plus | minus | question` (`main light dark deep wheel beam face driver`).
You can pass `{ palette: { main: '#…', … } }` to any train part to recolour it for another topic.

## Rebuild
```bash
node tools/export-assets.js                     # assets/svg + assets/png
NODE_USE_ENV_PROXY=1 node build-offline.mjs     # Some_Any_Trains_offline.html with fonts + audio/ inlined (env flag only behind a proxy)
```
