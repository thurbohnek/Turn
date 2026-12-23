# FIKS2-LØP: skjermbilder av utvalgte steder på banene (svinger, brobiter, sperringer) – kameraet panorerer dit under intro.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
SPOTS = [('kaia', -64, 180, 3.2), ('kaia', 300, 150, 5), ('sentrum', 660, 360, 2.4), ('broer', 360, -40, 2.4), ('stal', 220, 370, 4.5),
         ('femBroer', 216, 432, 4), ('storby', -20, -20, 2.4), ('villa', 700, 520, 3), ('skog', 216, 360, 4.5)]
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    cur = None
    for i, (tid, x, y, z) in enumerate(SPOTS):
        if tid != cur:
            if cur: await pg.evaluate("W.raceUI.leaveRace()"); await sim(pg, 5)
            await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',quick:true,opp:5}})"); cur = tid
        await pg.evaluate(f"(()=>{{const cd=W.camDirector;cd.cinematic('pan',{{at:{{x:{x},y:{y}}},z:{z}/cd.base(),k:60}})}})()")
        await pg.evaluate("for(let i=0;i<20;i++){E.rt+=1/30;GAME.update(0,1/30)}")
        await pg.screenshot(path=f'shots/fiks2_lop_spot_{i}_{tid}.png')
