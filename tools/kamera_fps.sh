#!/bin/bash
# KAMERA: fps-matrise. Bruk: tools/kamera_fps.sh fil.html tag [Q]
F=$1; TAG=$2; QQ=${3:-}
cd /home/claude/turn
for cfg in "sentrum dag 390 780" "storby natt 390 780" "ring dag 390 780" "sentrum dag 844 390" "storby natt 844 390" "ring dag 844 390"; do
 set -- $cfg
 r=$(TR=$1 TIME=$2 Q=$QQ CFGS=on SEC=6 timeout 120 python3 tools/test.py $F tools/t_fiks2fx_fps.py $3 $4 2>&1 | grep -E "^on|SUM" | head -2 | tr '\n' ' ')
 echo "$TAG $1 $2 ${3}x$4 Q=$QQ :: $r"
done
