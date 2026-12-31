#!/bin/bash
# Every picture of the deck, one after another. PY = python with bpy, F = output folder,
# GOLOS and HAND = ttf files of Golos Text 800 and Caveat 700.
cd "$(dirname "$0")"
run() { echo "$(date +%T) $*"; "$PY" "$@" 2>&1 | grep -E "Saved|Error|Traceback"; }
W=2000; H=1400
run stadium.py -- 1400 790 64 $F/tv.png $F/field.png
run dining.py -- $W $H 60 $F/dining.png
run flames.py $F/dining.png
run living.py -- $W $H 56 $F/living.png $F/tv.png
run hall.py -- $W $H 52 $F/hall.png
run desk.py -- $W $H 56 $F/desk.png $F
run house.py -- porch w1,w2,w3,w4,w5,door,gar $W $H 56 $F/porch.png
run house.py -- wide door 2600 1820 52 $F/base.exr
for k in w1 w2 w3 w4 w5 w6 w7 gar; do run house.py -- wide $k 2600 1820 36 $F/$k.exr only; done
echo FINISHED
