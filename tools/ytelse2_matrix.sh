#!/bin/bash
# YTELSE-2: lederens måling (t_fiks2fx_fps.py, CFGS=on SEC=6) for en fil over baner/kvaliteter. bruk: ytelse2_matrix.sh fil.html "sentrum:dag storby:natt" "auto medium" [rep]
F=$1; SC=${2:-"sentrum:dag storby:natt kaia:dag ring:dag"}; QS=${3:-"auto medium"}; REP=${4:-2}
for s in $SC; do IFS=: read t m <<<"$s"; for q in $QS; do for r in $(seq $REP); do
 Q2=$q; [ "$q" = auto ] && Q2=""
 out=$(TR=$t TIME=$m Q=$Q2 CFGS=on SEC=6 timeout 150 python3 /home/claude/turn/tools/test.py $F /home/claude/turn/tools/t_fiks2fx_fps.py 2>&1 | grep -E "^on|ERRORS" | grep -v agent-proxy)
 fps=$(echo "$out" | grep -o "'fps': [0-9.]*" | head -1 | cut -d' ' -f2); p95=$(echo "$out" | grep -o "'p95': [0-9.]*" | head -1 | cut -d' ' -f2); qq=$(echo "$out" | grep -o "q [a-zø]*" | head -1)
 err=$(echo "$out" | grep ERRORS | sed "s/'Failed to load resource: net::ERR_FAILED',\? \?//g")
 echo "$t $m $q rep$r fps=$fps p95=$p95 ($qq) $err"
done; done; done
