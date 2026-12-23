# RESPONS: testplate per bil (tools/respons_pad.js). Env: R_CARS (spire), R_LV (0), R_ANALOG=1 (styr via W.input.steerA)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS = os.environ.get('R_CARS', 'spire').split(',')
LV = int(os.environ.get('R_LV', '0'))
PAD = open(os.path.join(os.path.dirname(__file__), 'respons_pad.js')).read()
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg); await pg.evaluate(PAD)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    out = {}
    for car in CARS:
        up = "{motor:%d,turbo:%d,nitro:%d,dekk:%d,fjaering:%d,vekt:%d}" % ((LV,)*6)
        r = await J(pg, f"RP.run('{car}',{up},{{analog:{'true' if os.environ.get('R_ANALOG')=='1' else 'false'}}})")
        out[car] = r
        log(car, 'launch', r['launch']); log('  gassrespons', r['thr'], 'rulling g @60/120/200', r['coast60'], r['coast120'], r['coast200'], 'brems100', r['brake100'], 'brems200', r['brake200'])
        for s in r['steer']: log('  styr', s)
        log('  90°', r['turn'])
    tag = os.environ.get('R_TAG', 'x')
    json.dump(out, open(f'shots/respons_pad_{tag}.json', 'w'), indent=1)
