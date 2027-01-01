#!/bin/bash
# All pictures of the deck: render_all.sh <python with bpy> <folder for png> [ids...]; two at a time.
cd "$(dirname "$0")"; PY=$1; OUT=$2; shift 2; mkdir -p "$OUT"; export PY OUT
one() { w=1300; h=1480; [ $1 = cover ] && { w=2000; h=1250; }; $PY pics.py $1 "$OUT/$1.png" $w $h 32 > "$OUT/$1.log" 2>&1 || tail -n 3 "$OUT/$1.log"; echo "$1 done"; }
export -f one
[ $# = 0 ] && set -- cover s1 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 s12 s13
printf '%s\n' "$@" | nice xargs -P 2 -I{} bash -c 'one {}'
