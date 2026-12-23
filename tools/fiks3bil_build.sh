#!/bin/bash
# FIKS3-BIL: testbygg = mine filer (vehicles, racers) fra src/ + de andres filer fra et øyeblikksbilde.
# Bruk: tools/fiks3bil_build.sh [ut.html] [orig|snap|latest]
#   orig   = commit 0a072a4 (out/fiks3bil_orig)   snap = øyeblikksbilde av de andres arbeid (out/fiks3bil_snap)   latest = src/ slik den er nå
#   BASE=1 bruker også mine originale filer (før-måling).
cd /home/claude/turn
OUT=${1:-out/fiks3_bil.html}; SRC=${2:-snap}
mkdir -p out/f3tree/src; cp build.py out/f3tree/; ln -sfn /home/claude/turn/node_modules out/f3tree/node_modules
case $SRC in latest) cp src/*.js out/f3tree/src/;; orig) cp out/fiks3bil_orig/*.js out/f3tree/src/;; *) cp out/fiks3bil_$SRC/*.js out/f3tree/src/;; esac
if [ "$BASE" == "1" ]; then cp out/fiks3bil_orig/vehicles.js out/fiks3bil_orig/racers.js out/f3tree/src/; else cp src/vehicles.js src/racers.js out/f3tree/src/; fi
python3 out/f3tree/build.py /home/claude/turn/$OUT >/dev/null && echo "bygget $OUT ($SRC)"
