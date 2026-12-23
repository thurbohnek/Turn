# FIKS2-BIL: AI-tempo per bil, alene på banen (samme fører, ingen gummistrikk, ingen utjevning). Flygende runde (runde 2).
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR = os.environ.get('P_TRACKS','sentrum,villa,stal,skog').split(',')
CARS = os.environ.get('P_CARS','spire,bolt,kaze,trofast').split(',')
LV = int(os.environ.get('P_LV','0'))
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    res={}
    for car in CARS:
      for tid in TR:
        await pg.evaluate(f"(()=>{{const S=W.raceUI.save;const l={LV};S.owned['{car}']={{up:{{motor:l,turbo:l,nitro:l,dekk:l,fjaering:l,vekt:Math.max(0,l-1)}},col:'#3dd6ff'}};S.car='{car}'}})()")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:4,opp:0,time:'dag',quick:true}})")
        await sim(pg, 5)
        await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';v.racer.aiOn=true;v.racer.skill=1;v.racer.mistCool=1e9;v.racer.style='balansert';W.aiEqualize=0;W.rubberBand=false;W.RC.dbg=[]})()")
        t0=time.time()
        while time.time()-t0<120:
            await sim(pg,150)
            r=await J(pg,"(()=>{const r=W.race.racers[0];return{laps:(r.laps||[]).map(x=>+(+x).toFixed(2)),fin:r.finished,st:W.race.state,rs:r.veh.racer.respawnN||0,hp:Math.round(r.veh.hp)}})()")
            if len(r['laps'])>=3 or r['fin']: break
        res.setdefault(car,{})[tid]=min(r['laps'][1:3]) if len(r['laps'])>2 else None
        log(car,tid,r['laps'],'reset',r['rs'],'hp',r['hp']);os.environ.get('P_DBG') and log('  dbg',await J(pg,'W.RC.dbg'))
        await pg.evaluate("W.raceUI.leaveRace();W.aiEqualize=undefined;W.rubberBand=undefined"); await sim(pg,5)
    log('FLYGENDE RUNDE (s):'); [log(c, res[c]) for c in res]
    base=res.get('spire',{})
    import statistics
    for c in res:
        rel=[res[c][t]/base[t] for t in res[c] if res[c][t] and base.get(t)]
        log(c,'median relativt Spire', round(statistics.median(rel),3) if rel else None)
        log(c,'relativt Spire', round(sum(rel)/len(rel),3) if rel else None)
