# Five Festive Windows

Vocabulary, exercise 1 (Choose the correct item): an advent house with five shuttered windows.
`Five_Festive_Windows.html` is one file and works offline.

- `src/`: page, styles, lesson logic (`app.js`), touch protection and red pen (`input.js`)
- `render/`: the 3D scenes as Blender Python (`pip install bpy`), `render_all.sh` renders them
- `img/`: rendered pictures and animation frames, ready for the page
- `voice/`: Vibi recordings (voice "Gigi - Children's Book Narration") and word timings
- `python build.py`: packs everything into the HTML file (uses `img/` when there are no fresh renders)
