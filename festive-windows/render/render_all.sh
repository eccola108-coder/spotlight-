#!/bin/bash
# Renders everything into $OUT (default ./out). Needs: pip install bpy; NUMFONT = path to a .ttf for the numbers
cd "$(dirname "$0")"; OUT=${OUT:-$PWD/out}; PY=${PY:-python3}; mkdir -p "$OUT"; export RESUME=1 THREADS=1
{ for i in 1 2 3 4 5; do echo "scenes.py $i $OUT/s$i 1120 26 both"; done
  echo "cabinet.py day $OUT/day.png 2200 22"; echo "cabinet.py wall $OUT/wall.png 1600 24"
  for i in 5 2 1 3 4; do for r in 1-9 10-18 19-28 29-37; do echo "scenes.py $i $OUT/a$i 600 10 $r/39"; done; done; } | xargs -P4 -L1 $PY
{ echo "cabinet.py open $OUT/open.png 2200 20 $OUT"; echo "cabinet.py night $OUT/night.png 2200 24 $OUT"; } | THREADS=2 xargs -P2 -L1 $PY
