#!/bin/bash
# ktx.sh in.png out.ktx2 color|normal|data [size]  - KTX2: UASTC for normals of hero parts, ETC1S would show blocks there
set -e
K=/home/user/of-work/ktx/KTX-Software-4.4.2-Linux-x86_64; export LD_LIBRARY_PATH=$K/lib
R=(); [ -n "$4" ] && R=(--resize "$4x$4")
case $3 in
  color) A=(--t2 --encode uastc --uastc_quality 2 --uastc_rdo_l ${RDO:-1.2} --zcmp 19 --assign_oetf srgb) ;;
  etc)   A=(--t2 --encode etc1s --clevel 3 --qlevel ${Q:-200} --assign_oetf srgb) ;;
  normal) A=(--t2 --encode uastc --uastc_quality 2 --uastc_rdo_l ${RDO:-.7} --zcmp 19 --assign_oetf linear) ;;
  data)  A=(--t2 --encode uastc --uastc_quality 2 --uastc_rdo_l ${RDO:-1.5} --zcmp 19 --assign_oetf linear) ;;
  etcdata) A=(--t2 --encode etc1s --clevel 3 --qlevel ${Q:-200} --assign_oetf linear) ;;
esac
nice "$K/bin/toktx" --threads 2 --genmipmap "${A[@]}" "${R[@]}" "$2" "$1"; stat -c '%n %s' "$2"
