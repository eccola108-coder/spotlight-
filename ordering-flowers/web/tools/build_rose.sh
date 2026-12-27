#!/bin/bash
# build_rose.sh - from Blender results to one offline page. Steps can be chosen: build_rose.sh [light] [glb] [tex] [shop] [page]
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); W=/home/user/of-work; B=$W/build; PY="nice $W/venv/bin/python"; O=$B/web; mkdir -p $O; S=" ${*:-light glb tex shop page} "
if [[ $S == *" light "* ]]; then $PY $R/blender/transfer.py $O/rose $B/rose_bloom_1.npz $B/rose_sepals.npz; fi
if [[ $S == *" glb "* ]]; then
  $PY $R/blender/pack_flower.py rose $B/rose_bloom_1.npz - $B/_rose_raw.glb $B/rose_sepals.npz | tail -1
  node $R/web/tools/squeeze.mjs $B/_rose_raw.glb $O/rose.glb; node $R/web/tools/squeeze.mjs $B/rose_green.glb $O/rose_green.glb
fi
if [[ $S == *" tex "* ]]; then
  K=$R/web/tools/ktx.sh; T=$B/tex; j() { while [ $(jobs -rp | wc -l) -ge 2 ]; do sleep .3; done; "$@" & }
  j $K $T/rose_petal_front.png $O/rose_petal_front.ktx2 etc; j $K $T/rose_petal_back.png $O/rose_petal_back.ktx2 etc; j $K $T/rose_petal_orm.png $O/rose_petal_orm.ktx2 etcdata 1024
  j $K $T/rose_petal_normal.png $O/rose_petal_normal.ktx2 normal; j $K $T/petal_detail_normal.png $O/petal_detail_normal.ktx2 normal
  j $K $T/rose_leaf_front.png $O/rose_leaf_front.ktx2 etc; j $K $T/rose_leaf_back.png $O/rose_leaf_back.ktx2 etc 1024; j $K $T/rose_leaf_orm.png $O/rose_leaf_orm.ktx2 etcdata 1024; j $K $T/rose_leaf_normal.png $O/rose_leaf_normal.ktx2 normal; wait
fi
if [[ $S == *" shop "* ]]; then $PY $R/textures/pack_shop.py; fi
if [[ $S == *" page "* ]]; then node $R/web/build.mjs; fi
