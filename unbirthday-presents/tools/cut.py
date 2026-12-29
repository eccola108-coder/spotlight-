#!/usr/bin/env python3
"""python3 tools/cut.py <track 64 of the class CD, "Ex. 3, p. 53", mp3> : cuts the textbook recording into voice/d1..d20.mp3 (one sentence each, for a tap)
and voice/L1..L4.mp3 (what is heard on each of the four pages when the whole dialogue is played), and prints when each sentence starts there (HEAR in src/story.js)."""
import sys, os, subprocess
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); track = sys.argv[1]
GAIN = -5.0     # the CD is about -13 LUFS while speaking, the other recordings of the lesson are about -18
SENTENCES = [(15.24,17.24),(17.84,22.98),(23.72,27.36),(27.62,28.78),(29.28,30.50),(30.92,34.82),(35.06,36.20),(36.40,37.90),(38.32,41.42),(41.68,46.34),
             (46.70,48.60),(49.06,52.24),(52.92,55.60),(56.08,57.80),(58.18,60.54),(61.38,61.94),(62.48,65.10),(65.88,71.80),(72.46,81.00),(81.48,82.60)]
PAGES = [(12.2,30.70,1),(30.80,46.52,6),(46.62,62.10,11),(62.30,87.5,17)]      # from, to, first sentence
def cut(name, a, b, fin, fout):
    f = f'{here}/voice/{name}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-to',str(b),'-i',track,'-map_metadata','-1','-vn','-af',f'volume={GAIN}dB,afade=t=in:d={fin},afade=t=out:st={b-a-fout:.3f}:d={fout}','-ac','1','-ar','44100','-b:a','96k',f],check=True)
jobs = [(f'd{i+1}', a, b, .03, .12) for i,(a,b) in enumerate(SENTENCES)] + [(f'L{i+1}', a, b, 1.8 if i==0 else .02, 3.4 if i==3 else .05) for i,(a,b,_) in enumerate(PAGES)]
with ThreadPoolExecutor(4) as x: list(x.map(lambda j: cut(*j), jobs))
for i,(a,b,first) in enumerate(PAGES):
    end = PAGES[i+1][2] if i<3 else 21
    print(f"L{i+1}:", '['+','.join(f'[{SENTENCES[n-1][0]-a:.2f},\'d{n}\']' for n in range(first,end))+']')
