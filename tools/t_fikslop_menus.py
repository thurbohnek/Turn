# FIKS-LØP: menyer i stående/liggende (TAG=p|l): hoved, karriere, hurtig, innstillinger, garasje (bil/trim), resultat, pall
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG=os.environ.get('TAG','p')
async def S(pg,n): await pg.screenshot(path=f'shots/fiks_lop_{TAG}_{n}.png')
async def run(pg):
    await pg.wait_for_timeout(1200); await inject(pg)
    await S(pg,'tittel')
    await pg.touchscreen.tap(195, 200); await pg.wait_for_timeout(900)
    await S(pg,'hoved'); await issues(pg,'hoved')
    for scr_ in ['career','quick','settings','garage']:
        await pg.evaluate(f"W.raceUI.go('{scr_}')"); await pg.wait_for_timeout(900); await S(pg,scr_); log(scr_, await issues(pg,scr_))
    await pg.evaluate("W.raceUI.save.money=20000;W.raceUI.sel.garTab='trim'"); await pg.wait_for_timeout(600); await S(pg,'trim'); log('trim', await issues(pg,'trim'))
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:1,opp:7,time:'natt',quick:true})")
    await pg.evaluate("QA.startBot('pek',{noise:.6})")
    for i in range(40):
        await sim(pg,150)
        if await scr(pg)=='results': break
    await pg.wait_for_timeout(1500); await S(pg,'resultat'); log('res', await issues(pg,'res'), await J(pg,"W.race.result.place"))
    await pg.evaluate("W.raceUI.go('podium');(function(){})()")
    await pg.evaluate("(()=>{const R=W.raceUI;})()")
    b = await J(pg,"QA.find('VIS PALLEN')")
    await pg.evaluate("W.race.result.place=1")
    await pg.evaluate("W.raceUI.go('results')"); await pg.wait_for_timeout(500)
    if await tap(pg,'VIS PALLEN',wait=2500): await S(pg,'pall'); log('pall', await J(pg,"{ev:QA.ev.land||0,bm:W.render.bloomMul}"))
    await tap(pg,'FORTSETT',wait=800); log('etter pall', await J(pg,"{scr:W.raceUI.scr,veh:!!W.player.veh,n:W.vehicles.filter(v=>v._lr||v.racer).length}"))
