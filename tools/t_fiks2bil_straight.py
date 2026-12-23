# FIKS2-BIL: fart på rettstrekning (Elvekaia, 648 m). Fra 60 km/t med full gass: tid til 100/150/200 km/t og fart etter 120/250/500 m.
# Varianter: vanlig, nitro hele veien, slipstrøm (W.draftForce=1). Biler: F2_CARS.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS=os.environ.get('F2_CARS','spire,bolt').split(',')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    for car in CARS:
      await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{car}']={{up:{{}},col:'#3dd6ff'}};S.car='{car}'}})()")
      for var in ['vanlig','nitro','slipstrøm']:
        await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:3,opp:0,time:'dag',quick:true})")
        await pg.evaluate("W.track.ramps=[]")
        await sim(pg,130)
        r=await J(pg,"""(()=>{const L=W.track.line;let best=[0,0],cur=0,st=0;for(let i=0;i<L.length;i++){if(Math.abs(L[i].k||0)<.002){if(!cur)st=i;cur++;if(cur>best[1])best=[st,cur]}else cur=0}
          const p=L[best[0]+3],v=W.player.veh;v.driver='ai';v.racer.aiOn=true;v.racer.skill=1;v.racer.mistCool=1e9;W.rubberBand=false;
          W.resetRacer(v,p.x,p.y,p.a,true);W.raceSafeReset;v.ghostT=0;const sp=60/3.6;v.body.setLinearVelocity(PL.Vec2(Math.cos(p.a)*sp,Math.sin(p.a)*sp));v.gear=2;v.nitro=1;v.racer.nitroLock=false;
          window.__x0=p.x;window.__y0=p.y;return{len:best[1]*3,start:best[0]}})()""")
        if var=='nitro': await pg.evaluate("W.nitroInf=1")
        if var=='slipstrøm': await pg.evaluate("W.draftForce=1")
        rows=[]; marks={}; dmarks={}
        for i in range(400):
            await sim(pg,3,1/60) if False else await sim(pg,2,1/60)
            if var=='nitro': await pg.evaluate("W.player.veh.racer.nitroWant=true;W.player.veh.nitro=1")
            s=await J(pg,"[+W.race.raceT.toFixed(3),+(W.player.veh.speed()*3.6).toFixed(1),Math.hypot(W.player.veh.x-__x0,W.player.veh.y-__y0),W.player.veh.gear,+W.player.veh.rpm.toFixed(2)]")
            rows.append(s)
            for kmh in (100,150,200,250):
                if kmh not in marks and s[1]>=kmh: marks[kmh]=s
            for d in (120,250,500):
                if d not in dmarks and s[2]>=d: dmarks[d]=s[1]
            if s[2]>min(r['len']-20,560): break
        t0=rows[0][0]
        log(car, var, 'rett', r['len'],'m', 'tid fra 60:', {k:round(v[0]-t0,2) for k,v in marks.items()}, 'km/t etter m:', dmarks, 'maks', max(x[1] for x in rows), 'nitroOn', await J(pg,'W.player.veh.nitroOn'), 'draft', await J(pg,'+W.player.veh.draft.toFixed(2)'))
        await pg.evaluate("W.raceUI.leaveRace();W.draftForce=undefined;W.nitroInf=undefined;W.rubberBand=undefined"); await sim(pg,5)
