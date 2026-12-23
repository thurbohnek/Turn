# FIKS3-FX (kopi av t_fiks2fx_shots.py, + Q=kvalitet, SKIP=s før serien): skjermbildeserie i fart (sanntid, pek-bot), med fart, trauma, fartslinjer og fps per bilde.
# env: TAG (navn i filene), TR (bane, standard kaia), TIME (dag|natt|skumring), N (antall bilder), NITRO=1 (hold nitro under serien)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *

TAG = os.environ.get('TAG', 'x'); KMH = int(os.environ.get('KMH', '140')); TR = os.environ.get('TR', 'kaia'); TM = os.environ.get('TIME', 'dag'); N = int(os.environ.get('N', '8'))
INFO = """(()=>{const v=W.player.veh;if(!v||!v.body)return null;const lv=v.body.getLinearVelocity(),sp=Math.hypot(lv.x,lv.y);
 return{kmh:Math.round(sp*3.6),trauma:+(E.trauma||0).toFixed(3),sx:+(E.sx||0).toFixed(2),sy:+(E.sy||0).toFixed(2),sl:+(((W.render&&W.render._slV)||0)).toFixed(2),nitro:!!v.nitroOn,q:W.render&&W.render.quality,
  fxs:W.render&&W.render.stats&&W.render.stats.spd||null}})()"""

async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("QA.hook()")
    Q = os.environ.get('Q', '')
    if Q: await pg.evaluate(f"W.render.setQuality('{Q}')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:2,opp:5,time:'{TM}',quick:true}})")
    await pg.evaluate("QA.startBot('pek',{noise:.6});QA.ft=[]")
    t0 = time.time()
    while time.time() - t0 < 15:
        if await pg.evaluate("W.race&&W.race.state") == 'race': break
        await pg.wait_for_timeout(50)
    # vent til farten er høy
    t0 = time.time(); best = 0
    while time.time() - t0 < 30:
        I = await J(pg, INFO)
        if I and I['kmh'] > KMH: break
        await pg.wait_for_timeout(100)
    rows = []; k = 0; t0 = time.time()
    while k < N and time.time() - t0 < 60:
        if os.environ.get('NITRO') and k == N // 2:
            await pg.evaluate("(()=>{const v=W.player.veh;if(v){v.nitro=1;QA.key('ShiftLeft',true)}})()")
            await pg.wait_for_timeout(350)
        I = await J(pg, INFO)
        if I and (I['kmh'] > 115 or time.time() - t0 > 40):
            await pg.screenshot(path=f'shots/fiks3_fx_{TAG}_{k:02d}.png'); I['k'] = k; rows.append(I); k += 1
            await pg.wait_for_timeout(500)
        else:
            await pg.wait_for_timeout(120)
    await pg.evaluate("QA.key('ShiftLeft',false)")
    for r in rows: log(TAG, json.dumps(r, ensure_ascii=False))
    await pg.wait_for_timeout(2000)
    log(TAG, 'fps', await J(pg, "QA.ftStats(2400)"), 'q', await pg.evaluate("W.render&&W.render.quality"))
    log(TAG, 'QA-feil', await J(pg, "QA.errs"))
    await pg.evaluate("QA.stopBot()")
