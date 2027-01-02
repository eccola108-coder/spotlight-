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

## The living picture
Every scene is rendered as two layers, the room and the people with the near things, each in dusk and in warm light.
Each layer has a map of distances, so the page can turn the view (a finger on the picture) with real parallax, and maps
of regions: every right word wakes its own part of the picture. The whole sentence wakes the rest, the people move
(a loop of 6 to 8 frames) and small effects play. A tap on a person or thing plays the scene again and lights its words;
a tap on a word lights its thing. Which card belongs to which region: `wake` in src/scenes.json.

Regions: 1 to 3 lie in the people layer, 4 to 6 in the room layer (see `s.region(...)` in render/shots.py).

## Files
render/chars*.py             people, poses, faces, outfits
render/flat.py, rooms.py, kitchen.py, party.py, food.py, flowers.py, street.py, props.py ...   rooms, street, props
render/shots.py              cover and the 7 shots: cameras, lights, loops, maps
render/pack.py               raw renders -> render/out/<shot>/*.webp + meta.json (places of the effects, regions, depth)
src/js/gl.js, scene.js       the living picture in the page; board.js cards and reels; input.js touches and the pen
build.py                     makes Mums_Birthday.html (one file, works offline)

## Making it again
Work files, caches and raw renders lie outside the repo, in the folder $MUM_S (default: work/ in the temp folder).
Python with bpy 5, numpy, scipy, scikit-image, pillow. Cycles on the CPU with OIDN denoise, four cores:
    python render/chars.py                       the people once (caches)
    python render/shots.py s4 layers 1600 20     both layers in both lights, then the maps
    python render/shots.py s4 loop 1600 14       the moving frames
    python render/shots.py s4 points             places of flames, mouths, oven ...
    python render/pack.py s4 && python build.py
