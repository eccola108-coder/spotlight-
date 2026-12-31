#!/bin/bash
# renders every picture: render_all.sh <folder for the raw pictures> [samples]; needs `pip install bpy numpy pillow scikit-image scipy`
cd "$(dirname "$0")"; F=$1; S=${2:-32}; P=${PY:-python3}; mkdir -p $F/L
a() { ONLY=bg nice $P cover.py $F/cover.png 2400 1680 $S; ONLY=dragon nice $P cover.py $F/dragon.png 2400 1680 $S
  ONLY=dragon LID=1 CROP=.66,.92,.34,.56 nice $P cover.py $F/lid.png 2400 1680 $S; nice $P garden.py $F/garden.png 2100 1470 $S; nice $P table.py $F/table.png 2100 1470 $S; }
b() { nice $P lanterns.py $F/L 1400 1400 $S; nice $P parade.py $F/parade.png 2100 1470 $S; nice $P door.py $F/door.png 2100 1470 $S; nice $P feast.py $F/feast.png 2100 1470 $S; }
a & b & wait
