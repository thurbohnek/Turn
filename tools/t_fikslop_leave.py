import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    log('tittel', await J(pg, "{veh:W.player.veh&&W.player.veh.type,drv:W.player.veh&&W.player.veh.driver,scr:W.raceUI.scr}"))
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    log('meny', await J(pg, "{veh:W.player.veh&&W.player.veh.type,drv:W.player.veh&&W.player.veh.driver,scr:W.raceUI.scr,ts:E.ts}"))
    await pg.evaluate("W.raceUI.startRace({t:'storby',type:'bane',laps:1,opp:5,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.8})")
    for i in range(20):
        await sim(pg, 300)
        log(await J(pg, "{t:+W.race.raceT.toFixed(1),ts:+E.ts.toFixed(2),st:W.race.state,scr:W.raceUI.scr,pos:W.race.player.pos,s:Math.round(W.race.player.s),k:W.race.player.k,cp:W.race.player.cp}"))
        if await scr(pg) in ('results',): break
    await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
    log('etter', await J(pg, "{veh:W.player.veh&&W.player.veh.type,drv:W.player.veh&&W.player.veh.driver,dead:W.player.veh&&W.player.veh._dead}"))
