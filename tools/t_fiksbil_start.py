# FIKS-BIL: ruse i nedtellingen + perfekt start. Låser W.input.throttle til en verdi under nedtellingen og måler turtall ved GO og fart etter 3 s.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for thr in [0, .5, .7, 1.0]:
        await pg.evaluate("QA.evT=[]")
        await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:1,opp:5,time:'dag',quick:true})")
        await pg.evaluate(f"(()=>{{let T={thr};Object.defineProperty(W.input,'throttle',{{configurable:true,get(){{return W.race.state==='race'&&W.race.raceT>.05?1:T}},set(x){{}}}})}})()")
        rp=[]
        for i in range(40):
            await sim(pg,5)
            st=await J(pg,"{st:W.race.state,rpm:+W.player.veh.rpm.toFixed(2),sp:+W.player.veh.speed().toFixed(1)}")
            rp.append((st['st'][:3],st['rpm']))
            if st['st']=='race': break
        await sim(pg,90)
        r=await J(pg,"{sp:+(W.player.veh.speed()*3.6).toFixed(0),ev:W.events.filter(e=>/start/.test(e.type)).map(e=>e.type+(e.player?'(DU '+e.rpm.toFixed(2)+')':'')),ai:QA.evT.filter(e=>e[1]==='perfect_start').length}")
        log('gass',thr,'turtall i nedtelling',[x[1] for x in rp[-8:]],'→',r)
        if thr==.7: await pg.screenshot(path='shots/fiks_bil_start.png')
        await pg.evaluate("delete W.input.throttle;W.input.throttle=0;W.raceUI.leaveRace()"); await sim(pg,10)
