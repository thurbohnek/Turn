#!/bin/bash
# FIKS-BIL: bygg testbygg med mine filer + siste syntaktisk gyldige versjon av de andres filer
cd /home/claude/turn
for f in src/*.js; do b=$(basename $f); if node --check $f 2>/dev/null; then cp $f out/fbtree/src/$b; fi; done
python3 out/fbtree/build.py /home/claude/turn/out/fiks_bil.html
