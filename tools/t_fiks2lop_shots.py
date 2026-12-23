# FIKS2-LØP: skjermbilder i fart (stående/liggende, TAG), svingvarsel og chevron-skilt, og framoverblikk i px/m/s.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
LOOK="""(()=>{const v=W.player.veh,z=W.cam.z,lv=v.body.getLinearVelocity(),sp=Math.hypot(lv.x,lv.y),sx=(v.x-W.cam.x)*z+E.W/2,sy=(v.y-W.cam.y)*z+E.H/2,S=W.camDirector.safe||{t:0,b:0,l:0,r:0};
 const ux=lv.x/Math.max(sp,1e-3),uy=lv.y/Math.max(sp,1e-3);let t=1e9;if(ux>1e-6)t=Math.min(t,(E.W-S.r-sx)/ux);if(ux<-1e-6)t=Math.min(t,(S.l-sx)/ux);if(uy>1e-6)t=Math.min(t,(E.H-S.b-sy)/uy);if(uy<-1e-6)t=Math.min(t,(S.t-sy)/uy);
 return{kmh:Math.round(sp*3.6),z:+z.toFixed(2),fwd_m:Math.round(t/z),fwd_s:+((t/z)/Math.max(sp,1)).toFixed(2),carpx:+(4.2*z).toFixed(0)}})()"""
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(600)
    for tid, warm in [('kaia', 300), ('sentrum', 380), ('storby', 420), ('broer', 360)]:
        await pg.evaluate(f"W.raceUI.startRace({{t:'{tid}',quick:true,opp:5}})")
        await pg.evaluate("QA.startBot('pek',{noise:.6})")
        await sim(pg, warm)
        for k in range(3):
            await sim(pg, 24)
            await pg.screenshot(path=f'shots/fiks2_lop_{TAG}_fart_{tid}_{k}.png')
            log(tid, k, json.dumps(await J(pg, LOOK)))
        await pg.evaluate("QA.stopBot();W.raceUI.leaveRace()"); await sim(pg, 5)
