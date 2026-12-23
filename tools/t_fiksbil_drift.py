# FIKS-BIL: drift-målinger (vinkel, varighet, poeng) for Spire/Sabel/Hammer med pek-, knapp- og tastatur-bot på drift-banen
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
CARS=os.environ.get('FB_CARS','spire,sabel').split(',')
MODES=os.environ.get('FB_MODES','pek,knapp,tast').split(',')
TRK=os.environ.get('FB_TRK','gard')
TUNE=os.environ.get('FB_TUNE','{}')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate("""(()=>{const ou=GAME.update;GAME.update=function(dt,rdt){const r=ou.apply(this,arguments);const v=W.player&&W.player.veh,M=QA.dm;if(M&&v&&v.body&&W.race&&W.race.state==='race'){const a=Math.abs(v.drift||0),sp=v.speed();M.n++;if(sp>6){if(a>.1)M.t10+=dt;if(a>.22)M.t22+=dt;if(a>.4)M.t40+=dt;M.mx=Math.max(M.mx,a);if(a>.15){M.cur+=dt;M.sum+=a*dt;M.st+=dt;if(M.cur>M.best)M.best=M.cur}else{if(M.cur>.6)M.segs.push(+M.cur.toFixed(2));M.cur=0}if(a>1.4&&!M.inSpin){M.spins++;M.inSpin=true}if(a<.8)M.inSpin=false}M.spd+=sp*dt;M.T+=dt}return r};const oe=W.event;W.event=function(t,x,y,r,ex){if(t==='crash'&&QA.dm&&ex&&(ex.ent===W.player.veh||ex.other===W.player.veh)&&(ex.imp||0)>W.player.veh.mass*3)QA.dm.cr++;return oe.apply(this,arguments)}})()""")
    await pg.evaluate(f"W.driftTune={TUNE}")
    for car in CARS:
      for mode in MODES:
        await pg.evaluate(f"(()=>{{const S=W.raceUI.save;S.owned['{car}']={{up:{{}},col:'#fff'}};S.car='{car}';W.settings.assist=true}})()")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{TRK}',type:'drift',laps:1,opp:0,time:'dag',quick:true}})")
        await pg.evaluate("QA.dm={cr:0,n:0,t10:0,t22:0,t40:0,mx:0,cur:0,best:0,sum:0,st:0,segs:[],spins:0,inSpin:false,spd:0,T:0}")
        await pg.evaluate(f"QA.startBot('{mode}',{{noise:.6,aggr:1.4}})")
        shot_done=False
        for i in range(90):
            await sim(pg, 60)
            if not shot_done and await pg.evaluate("Math.abs(W.player.veh.drift||0)>.4"):
                await pg.screenshot(path=f'shots/fiks_bil_drift_{car}_{mode}.png'); shot_done=True
            if await scr(pg)=='results': break
        M=await J(pg,"QA.dm")
        res=await J(pg,"W.race.result&&{score:W.race.result.score,place:W.race.result.place,medal:W.race.result.medal}")
        sc=await pg.evaluate("W.race.drift.score")
        log('DRIFT',car,mode,'tid',round(M['T'],1),'s  >0,10:',round(M['t10'],1),' >0,22:',round(M['t22'],1),' >0,40:',round(M['t40'],1),' maks',round(M['mx'],2),' snittvinkel',round(M['sum']/max(.01,M['st']),2),' lengste',round(M['best'],2),'s  sladder>0,6s',len(M['segs']),' spinn',M['spins'],' krasj',M['cr'],' utenfor_s',(await J(pg,'QA.bot.stats.offT')).__round__(1),' snittfart',round(M['spd']/max(.01,M['T'])*3.6),'km/t  poeng',sc,res)
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
