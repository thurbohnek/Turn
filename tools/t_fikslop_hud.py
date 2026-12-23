# FIKS-LØP: skjermbilder av HUD i løp (stående/liggende avhengig av vindu), nordover og sørover
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await pg.touchscreen.tap(195, 200); await pg.wait_for_timeout(800)
    await shot(pg,'x') 
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:2,opp:5,time:'skumring',quick:true})")
    await pg.wait_for_timeout(1000); await pg.screenshot(path=f'shots/fiks_lop_{TAG}_intro.png')
    await pg.evaluate("QA.startBot('knapp',{noise:.8})")
    for i in range(6):
        await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f'shots/fiks_lop_{TAG}_race{i}.png')
        log(await J(pg,"QA.sample()"), await issues(pg,'race'))
    log('fps', await J(pg,"QA.ftStats(600)"))
