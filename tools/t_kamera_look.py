# KAMERA: kjør et løp med pek-boten i sanntid og ta skjermbilder + kameratall. env TR, TIME, CAM (følg|nord), TAG, N (antall bilder), DT (ms mellom), Q
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('TR','sentrum');TM=os.environ.get('TIME','dag');CAM=os.environ.get('CAM','følg');TAG=os.environ.get('TAG','look');N=int(os.environ.get('N','6'));DT=int(os.environ.get('DT','1500'));Q=os.environ.get('Q','medium')
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    if Q: await pg.evaluate(f"W.render.setQuality('{Q}')")
    await pg.evaluate(f"W.settings.cam='{CAM}';W.camFollow={'true' if CAM!='nord' else 'false'}")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    await pg.evaluate("W.settings.cam='"+CAM+"';W.camFollow="+('true' if CAM!='nord' else 'false')+";QA.startBot('pek',{noise:.6})")
    await pg.wait_for_timeout(int(os.environ.get('W0','5000')))
    for i in range(N):
        info = await J(pg, """(()=>{const v=W.player.veh,s=W.toScreen(v.x,v.y),C=W.cam,cd=W.camDirector,len=(v.car&&v.car.len)||v.len||4.2,sp=v.speed();
          return{kmh:Math.round(sp*3.6),r:+(C.r*57.3).toFixed(1),car:[Math.round(s.x),Math.round(s.y)],z:+C.z.toFixed(2),carPx:+(len*C.z).toFixed(1),look:+((s.y-(cd.safe?cd.safe.t:0))/C.z/Math.max(1,sp)).toFixed(2),
          noseScr:+(((v.a+C.r)*57.3+90+540)%360-180).toFixed(1),fps:QA.ftStats(60).fps,q:W.render.quality}})()""")
        log(TAG, i, json.dumps(info))
        await pg.screenshot(path=f'shots/kamera_{TAG}_{i}.png')
        await pg.wait_for_timeout(DT)
    log('feil', await J(pg,"QA.errs"))
