#!/bin/bash
# all.sh PYTHON_WITH_BPY OUT_DIR [width] [samples] — the whole set: five pictures in pieces (four at a time, one core each) and the alarm clock
P=$1; O=$2; W=${3:-1440}; S=${4:-12}; D=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$O"
job() { nice -n 10 "$P" "$D/shoot.py" "$O" "$1" "$2" "$W" "$S" 1 >> "$O/$1_${2//[:,]/_}.log" 2>&1; }
export -f job; export P O W S D
{ for n in term santa five mum hot; do echo "$n still"; done; for r in 1-16 16-31 31-46; do for n in term santa five mum hot; do echo "$n all:$r"; done; done; } | xargs -P 4 -L 1 bash -c 'job $0 $1'
nice -n 10 "$P" "$D/shoot.py" "$O" clock still 1300 40 4 > "$O/clock.log" 2>&1
echo done
