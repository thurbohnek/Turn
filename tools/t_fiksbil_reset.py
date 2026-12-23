# FIKS-BIL: stresstest av eksplosjonsvern og trygg tilbakestilling (Stålverksløkka + Storbyløypa)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(800)
    await pg.evaluate("""(()=>{const oe=W.explode;W.explode=function(x,y,p,src){if(!W.pl.isLocked())(QA.boom=QA.boom||[]).push([+W.t.toFixed(2),Math.round(x),Math.round(y),p,src?(src.kind+':'+(src.type||'')):'-']);return oe.apply(this,arguments)}})()""")
    for tid, typ in [('stal','bane'),('storby','sprint')]:
        await pg.evaluate("QA.boom=[];QA.evT=[]")
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',type:'{typ}',laps:2,opp:7,time:'dag',quick:true}})")
        await pg.evaluate("QA.startBot('pek',{noise:1.2})")
        await sim(pg, 30*14)
        info = await J(pg, """(()=>{const vs=W.racers.slice().sort((a,b)=>b.racer.prog-a.racer.prog);const m=vs[Math.floor(vs.length/2)];
          for(const v of W.racers)v.hp=Math.min(v.hp,8);W.explode(m.x,m.y,4.2,null);for(let k=0;k<4;k++)W.ignite({x:m.x+k*2-3,y:m.y+1},2);
          return{x:Math.round(m.x),y:Math.round(m.y),n:W.racers.length,noExpl:!!W.raceNoExplode}})()""")
        log(tid,'kaos ved',info)
        mins=[]
        for k in range(20):
            await sim(pg, 15)
            mins.append(min(await J(pg, "W.racers.map(v=>Math.round(v.hp))")))
        ev = await J(pg, "(()=>{const c={};for(const e of QA.evT)c[e[1]]=(c[e[1]]||0)+1;return c})()")
        log(tid,'eksplosjoner',len(await J(pg,"QA.boom")),'wrecked/respawn/reset',ev.get('wrecked',0),ev.get('respawn',0),ev.get('reset',0),'min hp',mins[:8])
        log(tid,'boom',await J(pg,"QA.boom.slice(0,12)"))
        r = await J(pg, """(()=>{const v=W.racers.find(o=>!o.racer.player);
           W.ignite({x:v.x+6,y:v.y},2);const fx=v.x+6,fy=v.y;W.resetRacer(v,fx,fy,v.a,true);const s=W.RC.lastSafe;
           const dfire=Math.min(...W.VK.fires.map(q=>Math.hypot(q.x-v.x,q.y-v.y)));const dcar=Math.min(...W.vehicles.filter(o=>o!==v).map(o=>Math.hypot(o.x-v.x,o.y-v.y)));
           return{fra:[Math.round(fx),Math.round(fy)],til:[Math.round(v.x),Math.round(v.y)],steg:s&&s.k,fare:s&&+s.d.toFixed(2),brann_m:+dfire.toFixed(1),bil_m:+dcar.toFixed(1),ghost:v.ghostT,inv:v.invulnT}})()""")
        log(tid,'reset inn i brann ->',r)
        await sim(pg, 30*20)
        log(tid,'20 s etter',await J(pg, "{t:W.race.raceT, wr:W.racers.filter(v=>v.wrecked).length, hp0:W.racers.filter(v=>v.hp<=0).length, stuck:W.racers.filter(v=>v.speed()<1).length}"))
        await pg.screenshot(path=f'shots/fiks_bil_reset_{tid}.png')
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 10)
