# FIKS-LØP: fps dag/natt i sanntid (8 biler, pek-bot), 25 s per bane
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for (t,tm) in [('sentrum','dag'),('kaia','dag'),('sentrum','natt')]:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{t}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1});QA.ft=[]")
        await pg.wait_for_timeout(25000)
        log('FPS',t,tm,await J(pg,"QA.ftStats(3000)"),await J(pg,"W.render&&W.render.quality"))
        await pg.screenshot(path=f'shots/fiks_lop_fps_{t}_{tm}.png')
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(500)
