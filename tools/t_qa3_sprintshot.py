# QA-3: skjermbilde av sprint-målgangen (Villaveien sprint) rett etter at lederen og spilleren passerer mål.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    await pg.evaluate("window.__fin=0;const oe=W.event;W.event=function(t){if(t==='finish')__fin++;return oe.apply(this,arguments)}")
    await pg.evaluate("W.raceUI.startRace({t:'villa',type:'sprint',opp:5,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('knapp',{noise:1.0,aggr:2})")
    k = 0
    for i in range(400):
        await sim(pg, 10)
        f = await J(pg, "__fin")
        if f >= 1 and k < 4:
            await pg.screenshot(path=f'shots/qa3_sprintmal_{k}.png'); log(k, await J(pg, "W.race.racers.map(r=>[r.player?'DU':r.name.split(' ')[0],Math.round(r.veh.hp),Math.round(r.veh.speed()*3.6),!!r.finished])")); k += 1
            await sim(pg, 20)
        if k >= 4: break
