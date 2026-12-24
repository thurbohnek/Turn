# KAMERA: bilens skjermplass gjennom en kjøring (hurtigsimulering, pek-bot): min/maks x/y, og om bilen (± halv lengde) noen gang overlapper rattet eller knappene.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('TR','sentrum');N=int(os.environ.get('N','2400'))
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    await pg.touchscreen.tap(await pg.evaluate("E.W/2"), await pg.evaluate("E.H*.4")); await pg.wait_for_timeout(600)
    await pg.evaluate(f"Math.random=E.seed(3);W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'dag',quick:true}});QA.startBot('pek',{{noise:.6}})")
    await sim(pg, 200)
    res = await J(pg, f"""(()=>{{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,ov=0,n=0,sx=[];const G=W.wheelGeom(),CR=W.ctrlRects(),B=W.steerBtnRects();
     const Z=[[G.cx-G.R,G.cy-G.R,G.cx+G.R,G.cy+G.R,'ratt'],[B.l.x,B.l.y,B.r.x+B.r.w,B.l.y+B.l.h,'styreknapper']];for(const k in CR){{const r=CR[k];Z.push([r.x,r.y,r.x+r.w,r.y+r.h,k])}}const hit={{}};let pr=null,rm=0,ra=0,rn=0;
     for(let i=0;i<{N};i++){{E.rt+=1/60;if(QA.bot)QA.botStep();GAME.update(1/60,1/60);if(W.race.state!=='race'||W.camDirector.cin)continue;if(pr!=null){{const w=Math.abs(E.angDiff(pr,W.cam.r))*60*57.3;rm=Math.max(rm,w);ra+=w;rn++}}pr=W.cam.r;const v=W.player.veh,s=W.toScreen(v.x,v.y),h=((v.car&&v.car.len)||4.2)*W.cam.z/2;n++;
      x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y);for(const z of Z)if(s.x+h>z[0]&&s.x-h<z[2]&&s.y+h>z[1]&&s.y-h<z[3]){{hit[z[4]]=(hit[z[4]]||0)+1}}}}
     return{{n,x:[Math.round(x0),Math.round(x1)],y:[Math.round(y0),Math.round(y1)],W:E.W,H:E.H,xPct:[+(x0/E.W*100).toFixed(1),+(x1/E.W*100).toFixed(1)],yPct:[+(y0/E.H*100).toFixed(1),+(y1/E.H*100).toFixed(1)],overlapp:hit,rattTopp:Math.round(G.cy-G.R),rotMaksGrS:+rm.toFixed(0),rotSnittGrS:+(ra/Math.max(1,rn)).toFixed(1),lap:W.race.player.lap}}}})()""")
    log('POS', TR, json.dumps(res))
