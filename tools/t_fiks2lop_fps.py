# FIKS2-LØP: fps i sanntid (8 biler, pek-bot), 20 s per bane. TRACKS=id:tid,... (standard: sentrum dag, kaia skumring, ring natt, storby natt)
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=[x.split(':') for x in os.environ.get('TRACKS','sentrum:dag,kaia:skumring,ring:natt,storby:natt').split(',')]
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    ids = await J(pg, "W.raceUI.TRACKS.map(t=>t.id)")
    for (t,tm) in TR:
        if t not in ids: continue
        await pg.evaluate(f"W.raceUI.startRace({{t:'{t}',type:'bane',laps:3,opp:7,time:'{tm}',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1});QA.ft=[]")
        await pg.wait_for_timeout(20000)
        log('FPS',t,tm,await J(pg,"QA.ftStats(3000)"),await J(pg,"W.render&&W.render.quality"),await J(pg,"Math.round(W.player.veh.speed()*3.6)"))
        await pg.screenshot(path=f'shots/fiks2_lop_fps_{t}_{tm}.png')
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(500)
