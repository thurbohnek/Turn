# FIKS2-LØP: hurtigløp (alle baner), garasje med kjøpsmelding, karriere, pause med bekreftelse, resultat/pause uten bygningsnavn. TAG=p|l
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
async def S(pg,n): await pg.screenshot(path=f'shots/fiks2_lop_{TAG}_{n}.png')
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500); await inject(pg)
    await pg.touchscreen.tap(195, 200); await pg.wait_for_timeout(900)
    await pg.evaluate("W.raceUI.go('career')"); await pg.wait_for_timeout(700); await S(pg,'karriere'); log('karriere', await issues(pg,'karriere'))
    log('åpne C-løp ved start:', await J(pg,"W.raceUI.CAREER.C.map((e,i)=>e.t+':'+(QA.btns().length>=0))"))
    await pg.evaluate("W.raceUI.go('quick')"); await pg.wait_for_timeout(600)
    for k in range(10):
        await pg.evaluate(f"W.raceUI.sel.track={k};W.raceUI.sel.type=W.raceUI.TRACKS[{k}].type"); await pg.wait_for_timeout(250)
        if k in (0,1,2,4): await S(pg,f'hurtig_{k}')
        log('hurtig', k, await issues(pg,f'hurtig{k}'))
    await pg.evaluate("W.raceUI.go('garage')"); await pg.wait_for_timeout(700)
    await pg.evaluate("W.raceUI.save.money=20000;W.raceUI.sel.garTab='trim'"); await pg.wait_for_timeout(400)
    b = await J(pg, "QA.btns().filter(b=>/kr$/.test(b.l))[0]")
    if b: await pg.touchscreen.tap(b['x']+b['w']/2, b['y']+b['h']/2)
    await pg.wait_for_timeout(300); await S(pg,'garasje_kjop'); log('garasje', await issues(pg,'garasje'))
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:1,opp:5,time:'dag',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})"); await sim(pg, 300)
    await pg.evaluate("W.race.paused=true;W.raceUI.go('pause')"); await pg.wait_for_timeout(500); await S(pg,'pause'); log('skilt i pause', await J(pg,"W.BT.butikk.sign"))
    await tap(pg,'AVSLUTT LØPET',wait=400); await S(pg,'pause_bekreft'); log('etter ett trykk:', await scr(pg), [x['l'] for x in await buttons(pg)])
    await tap(pg,'TRYKK IGJEN FOR Å AVSLUTTE',wait=800); log('etter to trykk:', await scr(pg))
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:1,opp:5,time:'skumring',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    for i in range(40):
        await sim(pg,150)
        if await scr(pg)=='results': break
    await pg.wait_for_timeout(1200); await S(pg,'resultat'); log('resultat', await issues(pg,'res'), 'skilt:', await J(pg,"W.BT.butikk.sign"))
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500); log('Esc på resultat →', await scr(pg))
