# KAMERA: skjermbilder av innstillinger og pause (kamera- og styringsvalg). env TAG
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500); await inject(pg)
    vw = await pg.evaluate("E.W"); vh = await pg.evaluate("E.H")
    await pg.touchscreen.tap(vw/2, vh*.4); await pg.wait_for_timeout(700)
    await pg.evaluate("W.raceUI.go('settings')"); await pg.wait_for_timeout(500)
    await tap(pg, 'Nord opp'); log('etter trykk', await J(pg, "[W.settings.cam,W.camFollow,JSON.parse(localStorage.getItem('sving_settings')).cam]"))
    await tap(pg, 'Knapper'); log('styring', await pg.evaluate("W.settings.steer"))
    await pg.screenshot(path=f'shots/kamera_meny_{TAG}.png')
    await tap(pg, 'Følger bilen'); await tap(pg, 'Ratt')
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:3,opp:5,time:'dag',quick:true})"); await pg.wait_for_timeout(3500)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    await pg.screenshot(path=f'shots/kamera_pause_{TAG}.png')
    log('feil', await J(pg, "QA.errs"))
