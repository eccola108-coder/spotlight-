# Mum's Birthday — shared design (Spotlight 6, Translator's Corner, ex. 10a, situation 1)

One HTML file for lessons on an iPad. The pupil translates 7 Russian sentences into English by hanging word cards on a
string like a party garland; verbs are small wooden reels that are turned to the right form. Each finished sentence
brings a 3D picture of one flat to life (Blender renders, stop-motion loops).

## The text (Russian = the book, word for word)
| # | Russian | English | picture |
|---|---|---|---|
| 1 | Мы всегда празднуем мамин день рождения. | We always celebrate Mum's birthday. | living room: Mum behind the table with the birthday pie and candles, girl, twins and Grandma around her, clapping |
| 2 | Он в ноябре, осенью. | It is in November, in autumn. | the big window: golden autumn street, falling leaves; on the wall a calendar NOVEMBER with a heart round the 4th |
| 3 | Я украшаю квартиру. | I decorate the flat. | the girl on a low stool hangs a paper garland in the living room; balloons, box of decorations |
| 4 | Бабушка печёт пирог и готовит особое блюдо. | Grandma bakes a pie and makes a special dish. | kitchen: Grandma in an apron and oven mitts with a golden lattice pie; a festive dish (roast chicken with herbs and vegetables) on the worktop, oven glowing |
| 5 | Мои братья-близнецы готовят яркие праздничные украшения. | My twin brothers make bright festive decorations. | the twins at a craft table: coloured paper, scissors, glue, paper chains, paper stars |
| 6 | Мы нарядно одеваемся, покупаем маме розы и поём её любимую песню. | We dress up, buy roses for Mum and sing her favourite song. | everyone dressed up in the living room, Mum holds a bunch of roses, the others sing |
| 7 | Вечером мы смотрим салют, потому что в этот день — национальный праздник. | In the evening we watch the fireworks because this day is a national holiday. | the family seen from behind / three-quarter at the big window, night, fireworks over the town |

People: Mum, Grandma, the girl ("I", about 11), twin brothers (about 8). NO dad, NO animals, no extra people.

## Look
Soft, cute, like characters of a good animated film. Warm home light inside, blue-lilac November dusk outside.
Muted, full colours: rose #b4506a, honey gold #d99a3d, teal #3f7f83, plum ink #3d3552, warm cream #fff6ea, autumn
orange #c8703a. Never neon, never pale-washed, never too dark.

## Units and conventions (Blender)
Metres, Z up, characters face -Y (towards the camera), origin on the floor between the feet.
Heights: girl 1.35, twins 1.18, Grandma 1.55, Mum 1.66. Big heads (child about 3.3 heads tall, adult about 4.6).
Table tops 0.70, chair seats 0.42, kitchen worktop 0.86, window sill 0.55, room height 2.6.

## Files
render/chars.py (+ helpers)  people, poses, faces, outfits
render/flat.py (+ helpers)   rooms, street, props
render/shots.py              the 7 shots, cameras, lights, loops (made last)
src/                         the deck; build.py makes Mums_Birthday.html
Work pictures, caches, .blend files: NOT in the repo, but in $S/work/<agent>/ where
S=/tmp/claude-0/s/460846622705/scratchpad

## Tools
Blender as a Python module: $S/bl/bin/python (bpy 5.2.6, numpy, scipy, scikit-image, pillow). Cycles CPU + OIDN denoise.
Four cores are shared by several workers: set scene.render.threads_mode='FIXED', threads=2.
Keep every command short (aim at about a minute): test renders about 640x480, 16-32 samples, denoised; cache finished
meshes/textures as .blend or .npz instead of rebuilding them; split independent renders into separate processes, at
most 2 at once. Bigger pictures only for the last check.
Do not look at other decks in this repository, do not download models, do not use picture services.
