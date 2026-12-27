# Sources and licences

Every downloaded texture is CC0 (public domain dedication, no attribution required; credited here anyway).
No downloaded geometry, no photographs, no paid or attribution-only assets.

## Room: table, walls, floor, window (`textures/shop_tex.py`, `blender/shop_shell.py`)

| Source | Author | Link | Licence | Used for | What was changed |
|---|---|---|---|---|---|
| Oak Wood Planks (4k: diffuse, normal GL, roughness) | Dimitrios Savva, Poly Haven | https://polyhaven.com/a/oak_wood_planks | CC0 1.0 | table top, table frame, bare wood of the sill | single boards cut out of the scan, each with its own crop, flip and scale (1.30-1.50, so that a 9-10 cm scan board becomes a 12-15 cm table board); uneven exposure taken out; reds pulled back, regraded to honey oak; new relief (dents, knife cuts, cracks, plugs, edge wear), water rings, wet ring, dirt, dry and oiled zones and a new roughness map computed on top |
| Plastered Wall 04 (2k: diffuse, normal GL) | Rob Tuytel, Poly Haven | https://polyhaven.com/a/plastered_wall_04 | CC0 1.0 | soft unevenness and small pits of the plaster | crop made seamless, colour used only as a faint brightness variation, own trowel strokes, hairline cracks and limewash colour |
| Beige Wall 001 (2k: diffuse, normal GL) | Dimitrios Savva, Rico Cilliers, Poly Haven | https://polyhaven.com/a/beige_wall_001 | CC0 1.0 | fine grain of the plaster | crop made seamless, relief reduced to 42 %, colour used only as a faint brightness variation |
| Scuffed Cement (2k: diffuse, normal GL) | Dimitrios Savva, Dario Barresi, Poly Haven | https://polyhaven.com/a/scuffed_cement | CC0 1.0 | surface of the stone flags | own layout of flags, joints and worn edges; a different crop, rotation and tone per flag; regraded to warm pale limestone |

Looked at and not used: `oak_veneer_01`, `white_oak_veneer`, `natural_walnut_veneer`, `clay_plaster`, `white_plaster_02`, `painted_plaster_wall` (Poly Haven), `Plaster001` (ambientCG).

Own work, computed from numbers: all geometry; end grain of the boards; paint, brush marks, chips and dirt on window and sill; brass of the handle; all light bakes and probes.

Software: Blender/Cycles (bpy, GPL; output is free of it), Open Image Denoise (Apache 2.0), numpy, scipy, OpenCV, OpenEXR.
