# KAMERA: skjermbilder i bestemte situasjoner (hurtigsimulering til situasjonen inntreffer). env TR, TIME, Q, TAG, WHAT=sving|sladd|krasj
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR=os.environ.get('TR','ring');TM=os.environ.get('TIME','dag');Q=os.environ.get('Q','medium');TAG=os.environ.get('TAG','x');WHAT=os.environ.get('WHAT','sving')
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate(f"W.render.setQuality('{Q}');W.render.auto=false;Math.random=E.seed(5)")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    await sim(pg, 240)
    cond = {'sving': "(()=>{const d=((W.cam.r*57.3)%90+90)%90;return d>15&&d<75&&W.player.veh.speed()>20})()",
            'sladd': "(()=>{const v=W.player.veh,l=v.body.getLinearVelocity(),h=Math.atan2(l.y,l.x);return Math.abs(E.angDiff(v.a,h))>.35&&v.speed()>12})()",
            'krasj': "W.events.some(e=>e.type==='crash'&&(e.ent===W.player.veh||e.veh===W.player.veh)&&e.imp>4000&&W.t-e.t<.15)"}[WHAT]
    if WHAT == 'sladd': await pg.evaluate("W.input._hand=true;W.mergeInput()")
    if WHAT == 'krasj': await pg.evaluate("QA.bot.noise=6")
    ok = False
    for i in range(240):
        await sim(pg, 4)
        if WHAT == 'sladd' and i % 20 == 0: await pg.evaluate("QA.hold('hand',true)")
        if await pg.evaluate(cond): ok = True; break
    await pg.evaluate("GAME.update=function(){}")
    await pg.wait_for_timeout(250)
    info = await J(pg, "(()=>{const v=W.player.veh,s=W.toScreen(v.x,v.y);return{ok:"+('true' if ok else 'false')+",kmh:Math.round(v.speed()*3.6),r:+(W.cam.r*57.3).toFixed(1),car:[Math.round(s.x),Math.round(s.y)],nose:+(((v.a+W.cam.r)*57.3+90+540)%360-180).toFixed(1)}})()")
    log(TAG, WHAT, json.dumps(info))
    await pg.screenshot(path=f'shots/kamera_{TAG}.png')
    log('feil', await J(pg, "QA.errs"))
