# FIKS-BIL: mange hurtigløp med AI-statistikk (vinnere, rundetider, krasj i første sving, spredning ved mål)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR = os.environ.get('FB_TRACKS', 'sentrum,stal,storby,skog,villa,broer').split(',')
REP = int(os.environ.get('FB_REP', '2'))
CAR = os.environ.get('FB_CAR', 'spire')
LAPS = int(os.environ.get('FB_LAPS', '2'))
TAG = os.environ.get('FB_TAG', 'x')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{CAR}']={{up:{{}},col:'#3dd6ff'}};S.car='{CAR}';S.unlocked={{C:true,B:true,A:true,S:true}}}})()")
    out=[]; wins={}
    for rep in range(REP):
      for tid in TR:
        await pg.evaluate("QA.evT=[];QA.crashT=[];(()=>{if(!QA._cw){QA._cw=1;const oe=W.event;W.event=function(t,x,y,r,ex){if(t==='crash'&&ex&&ex.ent&&ex.ent.racer&&ex.other&&ex.other.racer&&W.race&&W.race.state==='race')QA.crashT.push([+W.race.raceT.toFixed(1),Math.round(ex.imp||0),(ex.ent===W.player.veh||ex.other===W.player.veh)?1:0]);return oe.apply(this,arguments)}}})()")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'bane',laps:{LAPS},opp:5,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.2})")
        t0=time.time(); laps={}
        while time.time()-t0<200:
            await sim(pg, 150)
            if (await scr(pg)) in ('results','podium'): break
            if await pg.evaluate("W.race.state==='done'||W.race.state==='finish'&&!W.race.racers.some(r=>!r.finished)"): break
        r = await J(pg, """(()=>{const RS=W.race;const o=(RS.result&&RS.result.rows)||null;const ord=RS.order||RS.racers;
          return{t:+RS.raceT.toFixed(1),len:Math.round(RS.T.length),rows:ord.map(r=>({n:r.name.split(' ')[0],car:r.car.id,pl:!!r.player,fin:!!r.finished,time:r.time!=null?+r.time.toFixed(1):null,best:r.best!=null?+r.best.toFixed(1):null,laps:(r.laps||[]).map(x=>+(+x).toFixed(1)),rs:r.veh&&r.veh.racer?r.veh.racer.respawnN||0:0,style:r.style,skill:+(r.skill||0).toFixed(2)}))}})()""")
        cr = await J(pg, "QA.crashT")
        first=[c for c in cr if c[0]<12]; firstAI=[c for c in first if not c[2]]
        fin=[x['time'] for x in r['rows'] if x['time']]
        spread = round(max(fin)-min(fin),1) if len(fin)>1 else None
        w=r['rows'][0]; key=w['car']+('(DU)' if w['pl'] else '')
        wins[key]=wins.get(key,0)+1
        line={'bane':tid,'len':r['len'],'t':r['t'],'vinner':key,'rekkef':[(x['car'],'DU' if x['pl'] else x['style'][:4],x['time'],x['best'],x['rs']) for x in r['rows']],'krasj_sving1':len(first),'krasj_sving1_ai':len(firstAI),'krasj_tot':len(cr),'spredning_s':spread}
        log(json.dumps(line,ensure_ascii=False)); out.append(line)
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg,10)
    log('VINNERE',wins)
    log('SNITT krasj sving1',round(sum(l['krasj_sving1'] for l in out)/len(out),2),'bare AI',round(sum(l['krasj_sving1_ai'] for l in out)/len(out),2),'spredning',[l['spredning_s'] for l in out])
    open(f'shots/fiks_bil_race_{TAG}.json','w').write(json.dumps(out,ensure_ascii=False,indent=1))
