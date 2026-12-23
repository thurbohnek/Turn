# FIKS3-BIL: start fra stående per bil (alene, Elvekaia, AI-fører, ingen utjevning/gummistrikk). Fart og hjulspinn per 0,5 s.
# Env: L_CARS, L_LV, L_EQ=1 (utjevning mot Spire), L_PLAYER=1 (spillerens antispinn i stedet for AI)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS = os.environ.get('L_CARS', 'spire,bolt,kaze,trofast,hammer,sabel,nordlys,falk').split(',')
LV = int(os.environ.get('L_LV', '0'))
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    for car in CARS:
        await pg.evaluate(f"(()=>{{const S=W.raceUI.save;const l={LV};S.owned['{car}']={{up:{{motor:l,turbo:l,nitro:l,dekk:l,fjaering:l,vekt:Math.max(0,l-1)}},col:'#3dd6ff'}};S.car='{car}'}})()")
        await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:2,opp:0,time:'dag',quick:true})")
        await sim(pg, 3)
        eq = "W.aiEqualize=1;W.aiEqTarget={car:'spire',up:{}};" if os.environ.get('L_EQ') == '1' else "W.aiEqualize=0;"
        await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';v.racer.aiOn=true;v.racer.skill=1;v.racer.mistCool=1e9;v.racer.aiLaunch='meh';v.racer.eq=null;" + eq + "W.rubberBand=false})()")
        r = await J(pg, """(()=>{const v=W.player.veh,out=[];let t0=null,m={};for(let i=0;i<900;i++){E.rt+=1/30;GAME.update(1/30,1/30);if(W.race.state==='race'){if(t0==null)t0=W.race.raceT;const t=W.race.raceT-t0,p=v.racer.prog;
          for(const d of [50,100,250,400])if(m[d]==null&&p>=d)m[d]=+t.toFixed(2);if(i%15==0&&t<8)out.push([+t.toFixed(1),Math.round(v.kmh),+v.wheelspin.toFixed(2),v.gear,+v.throttle.toFixed(2)]);if(p>420)break}}return{m,out,P:Math.round(v.spec.P/1e3),mass:Math.round(v.mass),tq:+v.spec.tq.toFixed(2)}})()""")
        log(car, 'P', r['P'], 'kW', r['mass'], 'kg tq', r['tq'], 'tid til m:', r['m']); log('   ', r['out'])
        await pg.evaluate("W.raceUI.leaveRace();W.aiEqualize=undefined;W.aiEqTarget=undefined;W.rubberBand=undefined"); await sim(pg, 5)
