# FIKS-LØP: målgang (banner, sakte film, konfetti, fyrverkeri) – skjermbilder rett etter spillerens målgang
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 200); await pg.wait_for_timeout(800)
    await pg.evaluate("W.raceUI.startRace({t:'skog',type:'bane',laps:1,opp:3,time:'skumring',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.5})")
    for i in range(400):
        await sim(pg,30)
        if await pg.evaluate("W.race.state")=='finish': break
    await pg.evaluate("QA.stopBot()")
    for k in range(3):
        await pg.wait_for_timeout(600); await pg.screenshot(path=f'shots/fiks_lop_{TAG}_maal{k}.png')
    log(await J(pg,"{ev:QA.ev.cheer,fb:W.race.finBanner,ts:E.ts}"))
