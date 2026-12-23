# FIKS-BIL: fps i sanntid med 8 biler (dag og natt), samt skjermbilder fra løpet
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for (tid, tm) in [('sentrum','dag'),('stal','dag'),('storby','natt')]:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:2,opp:7,time:'{tm}',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.2});QA.ft=[]")
        ws=[]
        for i in range(6):
            await pg.wait_for_timeout(4000); ws.append(await J(pg,"QA.ftStats(240)"))
            if i in (2,5): await pg.screenshot(path=f'shots/fiks2_bil_{tid}_{tm}_{i}.png')
        log('FPS',tid,tm,await J(pg,"W.render&&W.render.quality"),await J(pg,"QA.ftStats(3000)"),'verste 4s:',min(ws,key=lambda f:f.get('fps',99)),'kmh',await J(pg,"Math.round(W.player.veh.speed()*3.6)"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(500)
