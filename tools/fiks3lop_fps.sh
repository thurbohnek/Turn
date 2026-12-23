#!/bin/bash
# FIKS3-LØP: fps før/etter vekselvis (samme belastning). Bruk: tools/fiks3lop_fps.sh "kaia:dag:medium sentrum:dag:medium ..." [utfil]
cd /home/claude/turn
OUT=${2:-shots/fiks3_lop_fps.txt}
for spec in $1; do IFS=: read TR TM Q <<< "$spec"
 for B in fiks3lop_before fiks3_lop; do
  R=$(TR=$TR TIME=$TM Q=$([ "$Q" == auto ] && echo "" || echo $Q) CFGS=on SEC=6 timeout 120 python3 tools/test.py out/$B.html tools/t_fiks2fx_fps.py 2>&1 | grep -v "agent-proxy\|accounts.google\|If a host\|Allowed domains\|Use the Read" | grep -o "{'fps'[^}]*}.*kmh [0-9]*" | head -2 | tr '\n' ' ')
  echo "$TR $TM $Q $B :: $R $(uptime | sed 's/.*average: //')" | tee -a $OUT
 done
done
