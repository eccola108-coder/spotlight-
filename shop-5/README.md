# At the shop (Spotlight Modular Test 3B, ex. 4)

An iPad game for "Look, read and complete": a boy buys food in a Пятёрочка shop.
**Open `At_the_shop_offline.html`**: it is one file that works offline (fonts, the rig, the voice and the code are inlined).

Slides: cover → e.g. (tomatoes, plays by itself) → Coke → milk → bread → receipt with points (3 per gap, first try, max 18) and Play again.
Open any slide with `?s=3`.

## Files (reusable)
| file | what |
|---|---|
| `person.js` | `<chubby-person who="boy|cashier">` SVG rig: springs, moods (calm happy think sad surprised), blinks, look-at, actions (`wave nod shake hop cheer walk point give reach emit`), `talk(sec)`, `setAudioLevel(v)` for lip sync |
| `index.html` | the deck: shop scene, drag/tap chips, till and coins, basket, pencil ink |
| `audio/` | Elliot voice clips, plus `voice.js`, which wraps them as data URIs (`node audio/make-voice-js.mjs`) |
| `build-offline.mjs` | `node build-offline.mjs` rebuilds the offline file |

## Voice clips (generated once, reuse; don't regenerate)
Voice: Elliot – Light & Professional (`8gNL8wXI7PQOc82yBLOg`), model eleven_multilingual_v2. The cashier says these lines with analyser lip sync.

| key | text |
|---|---|
| `tomatoes` | Here you are. That's two pounds twenty-five. |
| `coke` | Here you are. That's eighty-five pence. |
| `milk` | Here you are. That's one pound. |
| `bread` | Here you are. That's seventy pence. |
