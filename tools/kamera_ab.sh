#!/bin/bash
# KAMERA: fps vekselvis før/etter (følg og nord) per oppsett. Bruk: tools/kamera_ab.sh før.html etter.html [Q] [runder]
A=$1; B=$2; QQ=${3:-medium}; N=${4:-2}
cd /home/claude/turn
for cfg in "sentrum dag 390 780" "storby natt 390 780" "ring dag 390 780" "sentrum dag 844 390" "storby natt 844 390" "ring dag 844 390"; do
 set -- $cfg
 for k in $(seq $N); do
  for v in "før:$A:" "følg:$B:følg" "nord:$B:nord"; do IFS=: read tag f cam <<< "$v"
   r=$(CAM=$cam TR=$1 TIME=$2 Q=$QQ CFGS=on SEC=6 timeout 150 python3 tools/test.py $f tools/t_kamera_fps.py $3 $4 2>&1 | grep -E "^on" | head -1 | grep -o "'fps': [0-9.]*\|'p95': [0-9.]*\|kmh [0-9]*" | tr '\n' ' ')
   echo "$1 $2 ${3}x$4 $tag :: $r :: load $(cut -d' ' -f1 /proc/loadavg)"
  done
 done
done
