#!/bin/sh
# all.sh PYTHON_WITH_BPY OUT_DIR   (TOY_FONT = a bold .ttf)  — the still pictures first, then every frame; four renders side by side
cd "$(dirname "$0")"; mkdir -p "$2"
run() { xargs -P 4 -L 1 sh -c 'nice "$0" shoot.py "$1" "$2" "$3" 1120 "$4" 1 > "$1/$2_$3.log" 2>&1' "$1" "$2"; }
for n in park what went home you looking lost; do echo "$n raw 24"; done | run "$1" "$2"
for n in cover park what tv went you home looking lost park_spring park_autumn park_winter; do echo "$n still 28"; done | run "$1" "$2"
run "$1" "$2" <<'L'
tv all 12
park all 12
lost all 12
went all 12
cover all 12
home all 12
looking all 12
you all 12
what all 12
park_winter 12,13,14,15,16,17,18,19,20,21,22,23 12
park_spring 0,1,2,3,4,5,6,7,8,9,10,11 12
park_autumn 0,1,2,3,4,5,6,7,8,9,10,11 12
L
