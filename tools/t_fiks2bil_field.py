# FIKS2-BIL: feltbalanse. Mange simulerte løp med «menneskelig» pek-bot (Spire, ingen oppgraderinger).
# Rapporterer vinnerbil, vinnerens startplass/fører, spillerens plassering og avstand til vinneren.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
N = int(os.environ.get('F_N','10'))
EVS = os.environ.get('F_EV','career').split(',')   # career = karriere C løp 1 (Sentrum 2 runder), ellers banenavn
NOISE = float(os.environ.get('F_NOISE','1.2'))
TAG = os.environ.get('F_TAG','x')
BOT = os.environ.get('F_BOT','pek')
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("(()=>{const S=W.raceUI.save;S.owned.spire={up:{},col:'#3dd6ff'};S.car='spire'})()")
    out=[]; wins={}; places={}; t00=time.time()
    for k in range(N):
      for evn in EVS:
        ev = "Object.assign({},W.raceUI.CAREER?W.raceUI.CAREER.C[0]:{t:'kaia',type:'bane',laps:2,opp:5},{cls:'C',career:{cls:'C',i:0}})" if evn=='career' else f"{{t:'{evn}',type:'bane',laps:2,opp:5,time:'dag',quick:true}}"
        await pg.evaluate(f"W.raceUI.startRace({ev})")
        await pg.evaluate(f"QA.startBot('{BOT}',{{noise:{NOISE}}})")
        await pg.evaluate("window.__cr=[];if(!window.__crh){window.__crh=1;const oe=W.event;W.event=function(t,x,y,r,e){if(t==='crash'&&e&&e.ent&&e.ent.racer&&e.other&&e.other.racer&&W.race.state==='race')__cr.push([+W.race.raceT.toFixed(1),(e.ent===W.player.veh||e.other===W.player.veh)?1:0]);return oe.apply(this,arguments)}}")
        field = await J(pg,"W.race.racers.map(r=>[r.startSlot,r.car.id,(r.up&&r.up.motor)||0,r.player?'DU':r.name.split(' ')[0]])")
        t0=time.time()
        while time.time()-t0<150:
            await sim(pg,150)
            if await J(pg,"W.race.racers.every(r=>r.finished||r.out)||W.race.state==='done'||W.raceUI.scr==='results'"): break
        r = await J(pg,"""(()=>{const RS=W.race;const ord=RS.racers.slice().sort((a,b)=>(a.finished?a.time:1e9+(-(a.lap||0)*1e4-(a.prog||0)))-(b.finished?b.time:1e9+(-(b.lap||0)*1e4-(b.prog||0))));
          return ord.map(r=>({car:r.car.id,lv:(r.up&&r.up.motor)||0,pl:!!r.player,n:r.name.split(' ')[0],slot:r.startSlot,time:r.time!=null?+r.time.toFixed(2):null,skill:r.skill,style:r.style}))})()""")
        bst=await J(pg,"[QA.bot&&QA.bot.stats,W.player.veh&&W.player.veh.racer?W.player.veh.racer.respawnN||0:null]")
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace&&W.raceUI.leaveRace()"); await sim(pg,5)
        w=r[0]; key='DU' if w['pl'] else w['car']; wins[key]=wins.get(key,0)+1
        pp=[i+1 for i,x in enumerate(r) if x['pl']][0]; places[pp]=places.get(pp,0)+1
        pt=[x['time'] for x in r if x['pl']][0]
        gap=round(pt-w['time'],2) if pt and w['time'] and not w['pl'] else 0
        cr=await J(pg,"__cr"); c15=[c for c in cr if c[0]<15]
        line={'ev':evn,'krasj<15s':len(c15),'krasj<15s_ai':len([c for c in c15 if not c[1]]),'resets':await J(pg,"0"),'vinner':key,'vslot':w['slot'],'vfører':w['n'],'du':pp,'gap_s':gap,'rekke':[(x['car'],x['slot'],'DU' if x['pl'] else x['n'],x['time']) for x in r]}
        log(json.dumps(line,ensure_ascii=False)); out.append(line)
    log('krasj bil-bil første 15 s (snitt)', round(sum(l['krasj<15s'] for l in out)/len(out),2), 'bare AI', round(sum(l['krasj<15s_ai'] for l in out)/len(out),2))
    log('VINNERE',wins); log('SPILLERENS PLASSER',dict(sorted(places.items())))
    n=len(out); log('pall', sum(v for p,v in places.items() if p<=3),'/',n, 'snitt plass', round(sum(p*v for p,v in places.items())/n,2), 'sim-tid', round(time.time()-t00),'s')
    carpos={}
    for l in out:
        for i,x in enumerate(l['rekke']):
            if x[2]!='DU': carpos.setdefault(x[0],[]).append(i+1)
    log('AI snittplass per bil', {c:(round(sum(v)/len(v),2),len(v)) for c,v in carpos.items()})
    slotw={}
    for l in out: slotw[l['vslot']]=slotw.get(l['vslot'],0)+1
    log('vinnerens startplass', dict(sorted(slotw.items())))
    open(f'shots/fiks2_bil_field_{TAG}.json','w').write(json.dumps(out,ensure_ascii=False,indent=1))
