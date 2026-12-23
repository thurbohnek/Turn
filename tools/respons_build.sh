#!/bin/bash
# RESPONS: testbygg = mine filer (vehicles, racers) fra src/ + de andres filer fra commit 8b37f90 (out/resp_snap), så KAMERAs arbeid underveis ikke forstyrrer målingene.
# Bruk: tools/respons_build.sh ut.html [snap|latest]   BASE=1 = mine originale filer (før-måling, out/resp_orig)
cd /home/claude/turn
OUT=${1:-out/respons.html}; SRC=${2:-snap}
T=out/resp_tree; mkdir -p $T/src; cp build.py $T/; ln -sfn /home/claude/turn/node_modules $T/node_modules; rm -f $T/src/*.js
if [ "$SRC" == "latest" ]; then cp src/*.js $T/src/; else cp out/resp_snap/*.js $T/src/; fi
if [ "$BASE" == "1" ]; then cp out/resp_orig/vehicles.js out/resp_orig/racers.js $T/src/; else cp src/vehicles.js src/racers.js $T/src/; fi
python3 $T/build.py /home/claude/turn/$OUT >/dev/null && echo "bygget $OUT ($SRC, base=${BASE:-0})"
