# FIKS-BIL: rene AI-løp (spillerens bil kjøres også av AI) – rundetider, krasj, respawn for ulike W.aiBase / W.aiGrip
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('FB_TRACKS','sentrum,stal').split(',')
VALS=json.loads(os.environ.get('FB_VALS','[{}]'))
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    for val in VALS:
      for tid in TR:
        await pg.evaluate("QA.crashT=[];QA.crashX=[];(()=>{if(!QA._cw){QA._cw=1;const oe=W.event;W.event=function(t,x,y,r,ex){if(t==='crash'&&ex&&ex.ent&&ex.ent.racer&&ex.other&&ex.other.racer&&W.race&&W.race.state==='race'){QA.crashT.push(+W.race.raceT.toFixed(1));QA.crashX.push([+W.race.raceT.toFixed(1),Math.round(x),Math.round(y),Math.round(ex.imp),ex.ent.car.id,ex.other.car.id,+ex.ent.speed().toFixed(0),+ex.other.speed().toFixed(0),ex.ent.racer.passT>0?'P':'',ex.other.racer.passT>0?'P':''])}return oe.apply(this,arguments)}}})()")
        await pg.evaluate(f"(()=>{{Object.assign(W,{json.dumps(val)});W.raceUI.startRace({{t:'{tid}',type:'bane',laps:2,opp:7,time:'dag',quick:true}})}})()")
        await sim(pg,30*5)
        await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';v.racer.aiOn=true})()")
        t0=time.time()
        while time.time()-t0<150:
            await sim(pg,150)
            if await pg.evaluate("W.race.racers.filter(r=>r.finished).length>=6||W.race.raceT>200"): break
        r=await J(pg,"W.race.racers.map(r=>[r.car.id,r.style[0],+(r.skill||0).toFixed(2),r.best!=null?+r.best.toFixed(1):null,r.time!=null?+r.time.toFixed(1):null,r.veh.racer?r.veh.racer.respawnN||0:0,+(r.veh.powerMul||1).toFixed(2)]).sort((a,b)=>(a[4]||999)-(b[4]||999))")
        cr=await J(pg,"QA.crashT")
        fin=[x[4] for x in r if x[4]]
        log(json.dumps(val),tid,'krasj',len(cr),'sving1',len([c for c in cr if c<12]),'spredn',round(max(fin)-min(fin),1) if fin else None,r)
        if os.environ.get('FB_CX'): log('krasjsteder',await J(pg,'QA.crashX'))
        await pg.evaluate("W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg,10)
