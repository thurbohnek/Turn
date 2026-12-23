#!/bin/bash
# FIKS3-LØP: testbygg = mine filer (race.js, core.js) fra src/ + de andres filer fra øyeblikksbildet out/fiks3lop_orig (commit 0a072a4)
# Bruk: tools/fiks3lop_build.sh [ut.html] [--latest] [ekstra build.py-argumenter]   (--latest = de andres nyeste filer fra src/)
cd /home/claude/turn
OUT=${1:-out/fiks3_lop.html}; shift
mkdir -p out/f3ltree/src; cp build.py out/f3ltree/; ln -sfn /home/claude/turn/node_modules out/f3ltree/node_modules
if [ "$1" == "--latest" ]; then cp src/*.js out/f3ltree/src/; shift; else cp out/fiks3lop_orig/*.js out/f3ltree/src/; fi
cp src/race.js src/core.js out/f3ltree/src/
python3 out/f3ltree/build.py /home/claude/turn/$OUT "$@" >/dev/null && echo "bygget $OUT"
