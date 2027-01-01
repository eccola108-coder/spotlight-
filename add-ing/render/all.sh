#!/bin/sh
# all.sh PYTHON_WITH_BPY OUT_DIR   (TOY_FONT = a bold .ttf)  — bare-wood stills first, then every frame; four renders side by side
cd "$(dirname "$0")"; mkdir -p "$2"
V="stop sleep die run walk dance swim shop write laugh study play"
printf '%s\n' $V | xargs -P 4 -I{} sh -c "nice $1 shoot.py $2 {} raw 1120 20 1 > $2/{}_raw.log 2>&1"
printf '%s\n' run stop walk sleep cover die dance swim shop write laugh study play | xargs -P 4 -I{} sh -c "nice $1 shoot.py $2 {} all 800 12 1 > $2/{}.log 2>&1"
