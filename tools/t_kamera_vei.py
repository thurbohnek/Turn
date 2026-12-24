# KAMERA: veifølging. Slalåm på rett strekke (Elvekaia, tastatur A/D vekselvis med full gass) – kamerarotasjonens rate (grader/s) med
# veifølging (road) og gammel bilfølging (bil), samme bygg. Skjermplassering og skjermbilder shots/kamera_vei_*.png.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
W_=int(os.environ.get('VW','390'))
async def run(pg):
    out={}
    for mode in ['bil','vei']:
        await pg.evaluate("localStorage.clear()"); await pg.reload()
        for i in range(100):
            if await pg.evaluate("!!(window.W&&W.raceUI)"): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(400); await inject(pg)
        await pg.touchscreen.tap(await pg.evaluate("E.W/2"), await pg.evaluate("E.H*.4")); await pg.wait_for_timeout(500)
        await pg.evaluate(f"Math.random=E.seed(4);W.raceUI.startRace({{t:'kaia',type:'bane',laps:3,opp:5,time:'dag',quick:true}});W.camDirector.road={'false' if mode=='bil' else 'true'}")
        await pg.evaluate("W.key('KeyW',true)")
        r = await J(pg, """(()=>{const R=[],X=[],sl=[];let pr=null,t=0,side=0;
          for(let i=0;i<900;i++){E.rt+=1/60;t+=1/60;
           if(W.race.state==='race'&&t>1){const ph=Math.floor((t-1)/.45)%2;if(ph!==side){side=ph;W.key(ph?'KeyA':'KeyD',false);W.key(ph?'KeyD':'KeyA',true)}}
           GAME.update(1/60,1/60);const r=W.cam.r;if(pr!=null&&W.race.state==='race'&&t>3){R.push(Math.abs(E.angDiff(pr,r))*60*57.3);const v=W.player.veh,s=W.toScreen(v.x,v.y);X.push(s.x);sl.push(Math.abs(E.angDiff(v.a+r,-Math.PI/2))*57.3)}pr=r}
          W.key('KeyA',false);W.key('KeyD',false);const so=R.slice().sort((a,b)=>a-b),m=R.reduce((a,b)=>a+b,0)/R.length,ms=sl.reduce((a,b)=>a+b,0)/sl.length;
          return{rotMiddel:+m.toFixed(1),rotP95:+so[Math.floor(so.length*.95)].toFixed(1),rotMaks:+so[so.length-1].toFixed(1),bilVinkelPaaSkjerm:+ms.toFixed(1),x:[Math.round(Math.min(...X)),Math.round(Math.max(...X))],kmh:Math.round(W.player.veh.speed()*3.6),n:R.length}})()""")
        log('SLALÅM', mode, json.dumps(r))
        await pg.evaluate("W.key('KeyD',true)"); await sim(pg, 20); await pg.evaluate("GAME.update=function(){}"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'shots/kamera_vei_slalam_{mode}_{W_}.png')
    log('feil', await J(pg, "QA.errs"))
