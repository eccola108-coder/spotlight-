#!/bin/sh
# All eleven pictures: sh render3d/all.sh folder-for-png [python with bpy, scikit-image, scipy, pillow, fonttools, brotli].  About 25 minutes on 4 cores; then python webp.py folder
O=$(realpath "$1"); PY=${2:-python3}; cd "$(dirname "$0")"; N=${N:-48}; mkdir -p "$O/people"
for v in "liz sam_drink" "steve clown1" "clown2 mary" "sue tony_clap"; do echo "guests.py $O/people $v"; done | xargs -P 4 -I{} sh -c "$PY {} > /dev/null"
L="29 .62 1.32,1.53,.5 $N 1"; H="29 .62 9,0,0 $N 1"
{ echo "cafe.py $O/duo-l.png 2200 1550 tony,sam $L"; echo "cafe.py $O/tony-l.png 2200 1550 tony $H"; echo "cafe.py $O/duo-p.png 1550 2200 tony,sam 38 .10 .125,1.275,.235 $N 1"; echo "cafe.py $O/tony-p.png 1550 2200 tony 38 .36 9,0,0 $N 1"
  for s in 1 2 3 4; do echo "party.py $O/photo$s.png $s 1000 800 $N 1 $O/people"; done; echo "party.py $O/party.png 5 1300 800 $N 1 $O/people"
  echo "cafe.py $O/room-l.png 2200 1550 - $H"; echo "cafe.py $O/room-p.png 1550 2200 - 38 .36 9,0,0 $N 1"; } | xargs -P 4 -I{} sh -c "$PY {} > /dev/null"
ls "$O"
