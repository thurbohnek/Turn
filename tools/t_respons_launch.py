# RESPONS: spillerens start i løp (Elvekaia, knapp-bot med gass inne fra nedtellingen, ingen motstandere). 0–100/0–200 km/t fra KJØR.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS = os.environ.get('R_CARS', 'spire').split(',')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    for car in CARS:
        await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{car}']={{up:{{}},col:'#3dd6ff'}};S.car='{car}'}})()")
        res = []
        for mode in ['full', 'perfekt']:
            await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:2,opp:0,time:'dag',quick:true})")
            await pg.evaluate("QA.startBot('knapp',{noise:0,aggr:1.5,nitro:false})")
            r = await J(pg, """(()=>{const v=W.player.veh,m={};let t0=null,d=0;const PM=%s;for(let i=0;i<60*30;i++){E.rt+=1/60;if(QA.bot)QA.botStep();
               if(PM&&W.race.state!=='race'){QA.hold('gas',false);W.input._gas=false;W.input.throttle=.72;W.keys.KeyW=false}
               GAME.update(1/60,1/60);if(PM&&W.race.state!=='race'&&v.hold){}
               if(W.race.state==='race'){if(t0==null)t0=W.race.raceT;const t=W.race.raceT-t0,k=v.kmh;for(const s of[60,100,150,200])if(m[s]==null&&k>=s)m[s]=+t.toFixed(2);if(m[100]==null)m.d=Math.round(v.racer.prog);if(m[200]!=null||t>15)break}}return m})()""" % ('true' if mode == 'perfekt' else 'false'))
            res.append((mode, r))
            await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
        log(car, res)
