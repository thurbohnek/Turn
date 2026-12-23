# QA-2: nitro holdt inne (som en spiller som holder N2O-knappen) – hvor ofte fyrer nitro_on når tanken er tom? Kamerarykk, lyd, vibrasjon.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def run(pg):
    await pg.wait_for_timeout(1000); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("QA.wrapSfx()")
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:1,opp:3,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('tast',{noise:.6,nitro:false});window.__pun=0;const op=W.camDirector.punch.bind(W.camDirector);W.camDirector.punch=function(a,b){__pun++;return op(a,b)};window.__vib=0;const ov=E.vib;E.vib=function(){__vib++;return ov&&ov.apply(this,arguments)}")
    await sim(pg, 120)  # nedtelling
    await pg.evaluate("QA.key('ShiftLeft',true)")
    rows = []
    for i in range(20):
        await sim(pg, 30)
        rows.append(await J(pg, "[+W.race.raceT.toFixed(1),+W.player.veh.nitro.toFixed(3),W.player.veh.nitroOn,QA.ev.nitro_on||0,__pun,__vib,QA.sfx.play||0]"))
    log('t, nitro, på, nitro_on totalt, kamerarykk, vibrasjoner, sfx.play:'); [log(r) for r in rows]
    a, b = rows[5], rows[-1]
    log(f'Med tom tank: {(b[3]-a[3])/(b[0]-a[0]):.1f} nitro_on/s, {(b[4]-a[4])/(b[0]-a[0]):.1f} kamerarykk/s, {(b[5]-a[5])/(b[0]-a[0]):.1f} vibrasjoner/s')
    log('sfx play args', await J(pg, "QA.sfxArgs.play"))
