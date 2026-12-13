# Peep decks

Lesson game decks hosted by **Peep**, the duckling from `codex/pip-and-peep` (sprites are rendered from `Pip-and-Peep.glb`).

| file | what |
|---|---|
| `Frank_and_Harry_Peep.html` | Spotlight Workbook p. 40 ex. 5 *Translate the sentences* (possessive ’s / s’). Cover → rule “Whose?” → 12 tile-builder slides → finale with the whole text. |
| `tools/deck_template.html` | deck source; `%%PEEP%%` is replaced with the sprite JSON by `build.py` |
| `tools/render.html`, `poses.js`, `both.js` | three.js render of the GLB in headless Chromium → transparent PNG poses (idle, happy, think, oops, front, look, Pip+Peep) |
| `tools/peep_imgs.json` | packed WebP sprites |

Render: put `pp.glb` (from the pip-and-peep branch) next to `render.html`, `npm i three@0.174.0`, serve the folder on :8765, then
`node poses.js '[["idle",{}]]' out`. Bones: `Duck` (body), `Peep` (head), `Spark` (stars).
