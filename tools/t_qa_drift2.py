# QA: drift-prøve med Spire/Sabel, kjørehjelp på/av, tastatur-bot med håndbrekk i svinger.
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for car in ['spire','sabel']:
        for assist in ['true','false']:
            await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{car}']={{up:{{}},col:'#fff'}};S.car='{car}';W.settings.assist={assist}}})()")
            await pg.evaluate("W.raceUI.startRace({t:'gard',type:'drift',laps:1,opp:0,time:'dag',quick:true})")
            await pg.evaluate("QA.startBot('tast',{noise:.6,aggr:1.6})")
            mx=0
            for i in range(60):
                await sim(pg, 60); mx=max(mx, await pg.evaluate("W.race.drift.ang"))
                if await scr(pg)=='results': break
            log('DRIFT', car, 'assist', assist, 'maks vinkel', round(mx,2), await J(pg, "W.race.result&&{score:W.race.result.score,place:W.race.result.place}"))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
