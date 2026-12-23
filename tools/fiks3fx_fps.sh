#!/bin/bash
# FIKS3-FX: fps-matrise. Bruk: tools/fiks3fx_fps.sh bygg.html tag "kaia sentrum storby" "natt" "medium auto"
H=$1; TAG=$2; TRS=${3:-"kaia sentrum storby"}; TMS=${4:-"natt"}; QS=${5:-"medium auto"}
cd /home/claude/turn
for tm in $TMS; do for tr in $TRS; do for q in $QS; do QQ=$q; [ "$q" == auto ] && QQ=
 r=$(TR=$tr TIME=$tm Q=$QQ CFGS=on,on SEC=6 timeout 120 python3 tools/test.py $H tools/t_fiks2fx_fps.py 2>&1 | grep -E "^on|SUM|ERR" | sed -E "s/'speed'.*//" | tr '\n' ' ')
 echo "$TAG $tm $tr $q :: $r"; done; done; done
