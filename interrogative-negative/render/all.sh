#!/bin/sh
# all.sh PYTHON_WITH_BPY OUT_DIR   (TOY_FONT = a bold .ttf)  — four renders side by side; pictures that are already there are kept
cd "$(dirname "$0")"; mkdir -p "$2"
run() { xargs -P 4 -L 1 sh -c 'nice "$0" shoot.py "$1" "$2" "$3" "$4" "$5" 1 > "$1/$2_$3.log" 2>&1' "$1" "$2"; }
run "$1" "$2" <<'L'
arch x 1440 40
curtain all 1120 16
band still 1440 28
band_no still 1440 28
cola still 1440 28
cola_no still 1440 28
clowns still 1440 28
clowns_no still 1440 28
photo still 1440 28
photo_no still 1440 28
tired still 1440 28
tired_no still 1440 28
band mask 1440 4
cola mask 1440 4
clowns mask 1440 4
photo mask 1440 4
tired mask 1440 4
band all 1440 12
clowns all 1440 12
photo all 1440 12
clowns_no all 1440 12
band_no all 1440 12
tired all 1440 12
photo_no all 1440 12
tired_no all 1440 12
cola_no all 1440 12
cola all 1440 12
L
