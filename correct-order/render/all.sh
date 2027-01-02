#!/bin/bash
# all.sh PYTHON_WITH_BPY OUT_DIR [width] [samples] — the whole set: four rooms (one thread each) and the house
set -e
P=$1; O=$2; W=${3:-1440}; S=${4:-12}; D=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$O"
room() { nice -n 10 "$P" "$D/shoot.py" "$O" "$1" still "$W" "$S" 1 && nice -n 10 "$P" "$D/shoot.py" "$O" "$1" all "$W" "$S" 1; }
for n in card decorate drums loud; do room $n > "$O/$n.log" 2>&1 & done
wait
nice -n 10 "$P" "$D/shoot.py" "$O" house still 1400 24 4 > "$O/house.log" 2>&1
nice -n 10 "$P" "$D/shoot.py" "$O" ball still 96 32 4 > "$O/ball.log" 2>&1
echo done
