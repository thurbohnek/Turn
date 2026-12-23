# YTELSE: fps i racingbygget. env Q=lav|medium|høy|auto, TIME=dag|skumring|natt, SEC=mål-sekunder, PRE=js før måling
import asyncio,json,os
async def run(pg):
    q=os.environ.get('Q','medium');tm=os.environ.get('TIME','dag');sec=float(os.environ.get('SEC','6'));pre=os.environ.get('PRE','')
    await pg.wait_for_timeout(800)
    await pg.mouse.click(195,400)
    await pg.wait_for_timeout(400)
    await pg.evaluate(f"W.render&&W.render.setQuality('{q}');W.raceUI.startRace({{t:W.raceUI.TRACKS[0].id,type:'bane',laps:3,opp:7,time:'{tm}'}})")
    await pg.wait_for_timeout(7000)
    await pg.keyboard.down('KeyW')
    await pg.wait_for_timeout(1500)
    if pre: await pg.evaluate(pre)
    await pg.evaluate("window._ft=[];window._l=performance.now();(function f(t){window._ft.push(t-window._l);window._l=t;requestAnimationFrame(f)})(performance.now())")
    await pg.wait_for_timeout(int(sec*1000))
    r=await pg.evaluate("(()=>{const a=window._ft.slice(2).sort((x,y)=>x-y);const s=a.reduce((p,c)=>p+c,0);return {fps:+(a.length/(s/1000)).toFixed(1),med:+a[a.length>>1].toFixed(1),p90:+a[Math.floor(a.length*.9)].toFixed(1),n:a.length,q:W.render&&W.render.quality,state:W.race&&W.race.state,kmh:W.player&&W.player.veh?Math.round(W.player.veh.kmh||0):-1}})()")
    print('RESULT',q,tm,json.dumps(r))
    if os.environ.get('SHOT'): await pg.screenshot(path=os.environ['SHOT'])
