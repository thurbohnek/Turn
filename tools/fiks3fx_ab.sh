#!/bin/bash
# FIKS3-FX: fps før/etter vekselvis (samme last): tools/fiks3fx_ab.sh "kaia sentrum storby" "natt" "medium auto" > fil
cd /home/claude/turn
for tm in $2; do for tr in $1; do for q in $3; do QQ=$q; [ "$q" == auto ] && QQ=
 for b in for ny; do r=$(TR=$tr TIME=$tm Q=$QQ CFGS=on,on SEC=6 timeout 120 python3 tools/test.py out/fiks3fx_$b.html tools/t_fiks2fx_fps.py 2>&1 | grep -E "^on|SUM" | sed -E "s/'speed'.*//; s/'p50'[^}]*//" | tr '\n' ' ')
 echo "$b $tm $tr $q $(cut -d' ' -f1 /proc/loadavg) :: $r"; done; done; done; done
