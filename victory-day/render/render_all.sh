#!/bin/bash
# All pictures of the deck: render_all.sh <python with bpy> <folder for png> [ids...]; two at a time.
# The picture on the television (tv) is made first: it stands in scene s10.
cd "$(dirname "$0")"; PY=$1; OUT=$2; shift 2; mkdir -p "$OUT"
one() { $PY scenes.py $1 "$OUT/$1.png" $2 $3 $4 > "$OUT/$1.log" 2>&1 || tail -n 3 "$OUT/$1.log"; echo "$1 done"; }
export -f one; export PY OUT
if [ $# = 0 ]; then
  mkdir -p "$OUT/tv"; one tv 870 500 32; mv "$OUT/tv.png" "$OUT/tv/tv.png"; TVOUT=portraits/tv.png $PY compose.py "$OUT/tv" "$OUT/tv"
  one cover 2000 1250 32
  set -- s1 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 s12 s13 s14 s15 s16
fi
printf '%s\n' "$@" | nice xargs -P 2 -I{} bash -c 'one {} 1300 1480 32'
