#!/bin/bash
# KAMERA: testbygg = mine filer fra src/ + vehicles.js/racers.js fra 8b37f90 (out/kam_snap), så RESPONS sitt arbeid underveis ikke blandes inn.
# Bruk: tools/kamera_build.sh ut.html [--mods=… --title=…]   LATEST=1 = alle filer fra src/
cd /home/claude/turn
OUT=${1:-out/kamera.html}; shift
T=out/kam_tree; mkdir -p $T/src; ln -sfn /home/claude/turn/node_modules $T/node_modules; cp build.py $T/; rm -f $T/src/*.js
cp src/*.js $T/src/; if [ "$LATEST" != "1" ]; then cp out/kam_snap/vehicles.js out/kam_snap/racers.js $T/src/; fi
python3 $T/build.py /home/claude/turn/$OUT "$@" >/dev/null && echo "bygget $OUT"
