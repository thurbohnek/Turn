# FIKS2-BIL: røyktest – siden laster og et løp kan startes og kjøres i 3 s
async def run(pg):
    await pg.wait_for_timeout(1200)
    ok = await pg.evaluate("typeof GAME!=='undefined'&&!!W.raceUI")
    if not ok: print('SMOKE-FEIL: GAME mangler'); return
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:2,opp:5,time:'dag',quick:true})")
    await pg.evaluate("for(let i=0;i<200;i++){E.rt+=1/30;GAME.update(1/30*E.ts,1/30)}")
    print('SMOKE OK', await pg.evaluate("W.race.state+' '+W.racers.length"))
