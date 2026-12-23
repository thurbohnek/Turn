# KAMERA: tegnekost langs en kjøring (deterministisk: seedet Math.random, hurtigsimulering med pek-boten).
# Hvert STEP-bilde tegnes hele bildet (verden + lys/etterbehandling + HUD) REP ganger med getImageData-flush; minste tid brukes (mindre støy fra andre prosesser).
# env TR, TIME, CAM (følg|nord|''), SAMPLES, STEP, REP, W0 (bilder før måling)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('TR','sentrum');TM=os.environ.get('TIME','dag');CAM=os.environ.get('CAM','');S=int(os.environ.get('SAMPLES','120'));ST=int(os.environ.get('STEP','6'));REP=int(os.environ.get('REP','3'));W0=int(os.environ.get('W0','150'))
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("W.render.setQuality('medium');W.render.auto=false")
    await pg.evaluate("window.G_upd=GAME.update.bind(GAME);window.G_draw=GAME.draw.bind(GAME);window.G_hud=GAME.hud.bind(GAME);GAME.draw=function(){};GAME.hud=function(){}")
    if CAM: await pg.evaluate(f"W.settings.cam='{CAM}';W.camFollow={'false' if CAM=='nord' else 'true'}")
    await pg.evaluate("Math.random=E.seed(11)")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    if CAM: await pg.evaluate(f"W.settings.cam='{CAM}';W.camFollow={'false' if CAM=='nord' else 'true'}")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    await pg.evaluate("GAME.update=function(){}")  # sanntidsløkka står; vi driver selv
    await pg.evaluate(f"(()=>{{for(let i=0;i<{W0};i++){{E.rt+=1/60;if(QA.bot)QA.botStep();G_upd(1/60,1/60)}}}})()")
    res = await J(pg, f"""(()=>{{const c=E.ctx,fl=()=>c.getImageData(0,0,1,1),PN=()=>performance.now(),T=[],K=[],R=[],T0=[];
      for(let s=0;s<{S};s++){{for(let i=0;i<{ST};i++){{E.rt+=1/60;if(QA.bot)QA.botStep();G_upd(1/60,1/60)}}
       const nL=W.lights.length,r0=W.cam.r||0,one=()=>{{W.lights.length=nL;const t=PN();c.setTransform(E.dpr,0,0,E.dpr,0,0);c.save();G_draw(c);c.restore();E.drawVig&&!E.noVig&&E.drawVig(c);G_hud(c);fl();return PN()-t}};
       let best=1e9,b0=1e9;for(let r=0;r<{REP};r++){{W.cam.r=r0;W.camSet&&W.camSet();best=Math.min(best,one());if(r0){{W.cam.r=0;W.camSet();b0=Math.min(b0,one())}}}}W.cam.r=r0;W.camSet&&W.camSet();
       T.push(best);if(r0)T0.push([best,b0]);K.push(W.player.veh?W.player.veh.speed()*3.6:0);R.push(((W.cam.r||0)*57.3)%90)}}
      const srt=T.slice().sort((a,b)=>a-b),m=T.reduce((a,b)=>a+b,0)/T.length,off=R.filter(r=>Math.abs(r)>.01&&Math.abs(Math.abs(r)-90)>.01).length;
      return{{mean:+m.toFixed(2),p50:+srt[srt.length>>1].toFixed(2),p90:+srt[Math.floor(srt.length*.9)].toFixed(2),kmh:Math.round(K.reduce((a,b)=>a+b,0)/K.length),skrå:+(off/R.length).toFixed(2),n:T.length,q:W.render.quality,rotVsNord:T0.length?{{rot:+(T0.reduce((a,b)=>a+b[0],0)/T0.length).toFixed(2),nord:+(T0.reduce((a,b)=>a+b[1],0)/T0.length).toFixed(2),n:T0.length}}:null}}}})()""")
    log('KOST', TR, TM, CAM or 'std', json.dumps(res))
