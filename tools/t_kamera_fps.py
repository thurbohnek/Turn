# KAMERA (kopi av t_fiks2fx_fps.py + CAM=følg|nord): fps A/B i sanntid (pek-bot, 8 biler), fartseffektene av/på vekselvis. env TR, TIME, Q (kvalitet, standard auto), SEC
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TR = os.environ.get('TR', 'kaia'); TM = os.environ.get('TIME', 'dag'); Q = os.environ.get('Q', ''); SEC = float(os.environ.get('SEC', '5'))
CFGS = os.environ.get('CFGS', 'on,off,on,off').split(',')
SET = {'on': "{on:true,ground:1,wind:1,trail:1,heat:1,vib:1,edge:1}", 'off': "{on:false,ground:1,wind:1,trail:1,heat:1,vib:1,edge:1}",
       'noground': "{on:true,ground:0,wind:1,trail:1,heat:1,vib:1,edge:1}", 'notrail': "{on:true,ground:1,wind:1,trail:0,heat:1,vib:1,edge:1}",
       'noheat': "{on:true,ground:1,wind:1,trail:1,heat:0,vib:1,edge:1}", 'nowind': "{on:true,ground:1,wind:0,trail:1,heat:1,vib:1,edge:1}"}

CAM=os.environ.get("CAM","")
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload()
    for i in range(100):
        if await pg.evaluate("!!(window.W&&W.raceUI)"): break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("QA.hook()")
    if Q: await pg.evaluate(f"W.render.setQuality('{Q}')")
    await pg.evaluate(f"W.raceUI.startRace({{t:'{TR}',type:'bane',laps:3,opp:7,time:'{TM}',quick:true}})")
    if CAM: await pg.evaluate(f"W.settings.cam='{CAM}';W.camFollow={'false' if CAM=='nord' else 'true'}")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    await pg.wait_for_timeout(7000)
    res = {}
    for cfg in CFGS:
        await pg.evaluate(f"W.render.speedFx&&Object.assign(W.render.speedFx,{SET[cfg]})")
        await pg.wait_for_timeout(600); await pg.evaluate("QA.ft=[]")
        ks = []
        for i in range(int(SEC * 2)):
            await pg.wait_for_timeout(500); ks.append(await pg.evaluate("W.player.veh?Math.round(Math.hypot(W.player.vx,W.player.vy)*3.6):0"))
        st = await J(pg, "QA.ftStats(2000)")
        log(cfg, 'q', await pg.evaluate("W.render.quality"), st, 'kmh', sorted(ks)[len(ks)//2], 'speed', await J(pg, "W.render.speedState&&W.render.speedState()"))
        res.setdefault(cfg, []).append(st.get('fps'))
    log('SUM', res, 'QA-feil', await J(pg, "QA.errs"))
