#!/bin/bash
# FIKS2-BIL: testbygg = mine filer (vehicles, racers) + siste fungerende versjon av de andres filer (out/f2good/src)
cd /home/claude/turn
mkdir -p out/f2tree/src out/f2good/src; cp build.py out/f2tree/; ln -sfn /home/claude/turn/node_modules out/f2tree/node_modules
[ -z "$(ls out/f2good/src)" ] && cp out/fbtree/src/*.js out/f2good/src/
cp out/f2good/src/*.js out/f2tree/src/
for f in src/*.js; do b=$(basename $f); if node --check $f 2>/dev/null; then cp $f out/f2tree/src/$b; fi; done
python3 out/f2tree/build.py /home/claude/turn/out/fiks2_bil.html >/dev/null
if python3 tools/test.py out/fiks2_bil.html tools/t_fiks2bil_smoke.py 2>&1 | grep -q "pageerror\|SMOKE-FEIL"; then
  echo "nyeste filer feiler – bruker siste fungerende versjon av de andres filer"
  cp out/f2good/src/*.js out/f2tree/src/; cp src/vehicles.js src/racers.js out/f2tree/src/
  python3 out/f2tree/build.py /home/claude/turn/out/fiks2_bil.html >/dev/null
  python3 tools/test.py out/fiks2_bil.html tools/t_fiks2bil_smoke.py 2>&1 | grep "pageerror\|SMOKE" | head -3
else
  cp out/f2tree/src/*.js out/f2good/src/; echo "bygget med nyeste filer"
fi
