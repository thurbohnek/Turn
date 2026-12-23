# QA: fps i sanntid (dag/natt, eksplosjoner på Stålverksløkka) + drift-prøve med knappe-bot (håndbrekk) og tastatur-bot.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *

async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for (tid, tm) in [('sentrum', 'dag'), ('sentrum', 'natt'), ('stal', 'natt')]:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:2,opp:7,time:'{tm}',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.2});QA.ft=[]")
        worst = []
        for i in range(9):
            await pg.wait_for_timeout(5000)
            fs = await J(pg, "QA.ftStats(300)"); worst.append(fs)
        log(f'FPS {tid} {tm} (8 biler, kvalitet', await J(pg, "W.render&&W.render.quality"), '):', await J(pg, "QA.ftStats(3000)"), 'verste 5s-vindu:', min(worst, key=lambda f: f.get('fps', 99)))
        await shot(pg, f'fps_{tid}_{tm}')
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await pg.wait_for_timeout(500)
    for mode in ['knapp', 'tast']:
        await pg.evaluate("W.raceUI.startRace({t:'gard',type:'drift',laps:2,opp:0,time:'dag',quick:true})")
        await pg.evaluate(f"QA.startBot('{mode}',{{noise:.8,aggr:1.4}})")
        for i in range(60):
            await sim(pg, 150)
            if await scr(pg) == 'results': break
        log('DRIFT', mode, await J(pg, "{res:W.race.result&&{score:W.race.result.score,place:W.race.result.place,prize:W.race.result.prize},drift:W.race.drift,goal:W.race.ev&&W.race.ev.goal}"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
    # car comparison: AI-bil mot spillerens startbil i klasse C
    log('AI-klasse C-biler og spillerens', await J(pg, "['spire','bolt','kaze','trofast'].map(id=>[id,W.carStats(id,{})])"))
