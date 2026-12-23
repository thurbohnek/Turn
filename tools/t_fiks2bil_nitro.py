# FIKS2-BIL: nitro-hysterese. Hold Shift i 20 s (tom tank), slipp, trykk på nytt. Teller nitro_on.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:2,opp:5,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('tast',{noise:.6,nitro:false});window.__pun=0;const op=W.camDirector.punch.bind(W.camDirector);W.camDirector.punch=function(a,b){__pun++;return op(a,b)}")
    await sim(pg, 120)
    await pg.evaluate("window.__pl=0;const oe0=W.event;W.event=function(t,x,y,r,e){if(t==='nitro_on'&&e&&e.veh===W.player.veh)__pl++;return oe0.apply(this,arguments)}")
    await pg.evaluate("QA.ev.nitro_on=0;QA.key('ShiftLeft',true)")
    rows=[]
    for i in range(40):
        await sim(pg, 15)
        rows.append(await J(pg, "[+W.race.raceT.toFixed(1),+W.player.veh.nitro.toFixed(3),W.player.veh.nitroOn,__pl,__pun]"))
    log('holdt 20 s:', rows[::4]); log('nitro_on mens holdt (20 s):', rows[-1][3], 'punch', rows[-1][4])
    await pg.evaluate("QA.key('ShiftLeft',false)"); await sim(pg, 6)
    # tøm igjen, slipp ved ~10 %, trykk på nytt -> skal IKKE starte
    await pg.evaluate("W.player.veh.nitro=.12;W.player.veh.racer.nitroLock=true")
    n0=await J(pg,"__pl"); await pg.evaluate("QA.key('ShiftLeft',true)"); await sim(pg, 10)
    log('trykk med 12 % (låst) -> nitroOn', await J(pg,"W.player.veh.nitroOn"), 'nye nitro_on', await J(pg,"__pl")-n0)
    await pg.evaluate("QA.key('ShiftLeft',false)"); await sim(pg, 2)
    n0=await J(pg,"__pl"); lvl=await J(pg,"W.player.veh.nitro")
    await pg.evaluate("QA.key('ShiftLeft',true)"); await sim(pg, 10)
    log('trykk på nytt med tank', round(lvl,3), '-> nitroOn', await J(pg,"W.player.veh.nitroOn"), 'nye nitro_on', await J(pg,"__pl")-n0)
    await pg.evaluate("QA.key('ShiftLeft',false)")
    # vent til tanken >25 %, trykk
    for i in range(60):
        await sim(pg, 30)
        if await J(pg,"W.player.veh.nitro>=.26"): break
    n0=await J(pg,"__pl"); lvl=await J(pg,"W.player.veh.nitro")
    await pg.evaluate("QA.key('ShiftLeft',true)"); await sim(pg, 10)
    log('trykk på nytt med tank', round(lvl,3), '-> nitroOn', await J(pg,"W.player.veh.nitroOn"), 'nye nitro_on', await J(pg,"__pl")-n0)
    await pg.evaluate("QA.key('ShiftLeft',false)")
    # AI: tell nitro_on per AI
    await pg.evaluate("window.__ai={};const oe=W.event;W.event=function(t,x,y,r,e){if(t==='nitro_on'&&e&&e.veh&&!e.veh.racer.player)__ai[e.veh.racer.name]=(__ai[e.veh.racer.name]||0)+1;return oe.apply(this,arguments)}")
    await sim(pg, 900)
    log('AI nitro_on på 30 s:', await J(pg,"__ai"))
    log('feil', await J(pg,"QA.errs"))
