#!/bin/bash
# renders every picture that is not there yet: render_all.sh <folder for the raw pictures> [samples] [a = only the places, b = only the long scroll]
# needs `pip install bpy numpy pillow scipy`; then: python compose.py <raw> ../img
cd "$(dirname "$0")"; F=$1; S=${2:-32}; P=${PY:-python3}; mkdir -p "$F"
one() { [ -f "$F/$1$2.png" ] || { nice "$P" scroll.py $1 $2 "$F/part_$1$2.png" $3 $4 $S && mv "$F/part_$1$2.png" "$F/$1$2.png"; }; }
a() { for p in p1 p2 p3 p4 p5 p6 p7; do for o in 1 0; do one $p $o 1300 1480; done; done; }
b() { export DET=.7; one pano 1 5000 2083; one pano 0 1760 733; }
[ -f "$F/roller.png" ] || "$P" roller.py "$F/roller.png"
case "$3" in a) a;; b) b;; *) a & b & wait;; esac
