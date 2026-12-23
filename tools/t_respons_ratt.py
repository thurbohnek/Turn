# RESPONS: rattet i et ekte løp (KAMERAs W.wheel → W.input.steerA → vehicles.js). Elvekaia, ingen motstandere. Rattsteg ved ~100 km/t.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("(()=>{const S=W.raceUI.save;S.owned.spire={up:{},col:'#3dd6ff'};S.car='spire';W.settings.steer='ratt'})()")
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:2,opp:0,time:'dag',quick:true})")
    r = await J(pg, """(()=>{const v=W.player.veh,out=[];let ph=0,t1=0;W.keys.KeyW=true;for(let i=0;i<60*20;i++){E.rt+=1/60;if(ph===1){W.wheel.g={id:-1,fake:1};W.wheel.raw=.5}GAME.update(1/60,1/60);
      if(W.race.state==='race'&&ph===0&&v.kmh>100){ph=1;t1=W.race.raceT}
      if(ph===1){out.push([+(W.race.raceT-t1).toFixed(3),W.input.steerMode,W.input.steerA,+v.delta.toFixed(3),+(v.steerIn||0).toFixed(2)]);if(W.race.raceT-t1>.25)break}}W.keys.KeyW=false;W.wheel.g=null;return out})()""")
    for x in r[:16]: log(x)
