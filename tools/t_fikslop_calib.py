# FIKS-LØP: kalibrering – beste rundetid per bane (Spire, pek-bot, alene) og driftpoeng (Spire/Sabel, knapp- og tastbot)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
ONLY=os.environ.get('ONLY','')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    if 'drift' not in ONLY:
      for t in ['sentrum','kaia','villa','stal','skog','storby','broer','gard']:
        if ONLY and t not in ONLY: continue
        await pg.evaluate(f"W.raceUI.startRace({{t:'{t}',type:'tid',laps:3,opp:0,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:.6})")
        for i in range(60):
            await sim(pg, 150)
            if await scr(pg) in ('results',): break
        log('LAP', t, await J(pg, "{len:Math.round(W.track.length),laps:W.race.player.laps.map(x=>+x.toFixed(1)),best:W.race.player.best&&+W.race.player.best.toFixed(2)}"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
    for car in ['spire','sabel']:
      for mode in ['knapp','tast','pek']:
        await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{car}']={{up:{{}},col:'#fff'}};S.car='{car}';W.settings.assist=true}})()")
        await pg.evaluate("W.raceUI.startRace({t:'gard',type:'drift',laps:2,opp:0,time:'dag',quick:true})")
        await pg.evaluate(f"QA.startBot('{mode}',{{noise:.6,aggr:1.5}})")
        mx=0
        for i in range(80):
            await sim(pg, 60); mx=max(mx, await pg.evaluate("W.race.drift.ang"))
            if await scr(pg)=='results': break
        log('DRIFT', car, mode, round(mx,2), await J(pg, "W.race.result&&{score:W.race.result.score,t:+W.race.raceT.toFixed(1),len:Math.round(W.track.length)}"))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
