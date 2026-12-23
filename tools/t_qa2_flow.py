# QA-2: avslutt løp fra pause, start på nytt, intro/nedtelling-bilder, garasje, pall (med AI-styrt spillerbil), natt.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
async def tapl(pg, lab, w=700):
    b = await J(pg, f"QA.find({json.dumps(lab)})")
    if not b: log('!! mangler', lab, [x['l'] for x in await buttons(pg)]); return False
    await pg.touchscreen.tap(b['x'], b['y']); await pg.wait_for_timeout(w); return True
async def run(pg):
    await pg.wait_for_timeout(800); await inject(pg)
    for _ in range(10):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(300)
        if await scr(pg) == 'main': break
    await pg.evaluate("QA.wrapSfx()")
    await shot(pg, '2f_hoved')
    # intro/nedtelling
    await pg.evaluate("W.raceUI.startRace({t:'kaia',type:'bane',laps:1,opp:5,time:'natt',quick:true})")
    for i in range(6):
        await pg.wait_for_timeout(500); await shot(pg, f'2f_intro{i}'); log('intro', i, await J(pg, "[W.race.state,+W.race.stT.toFixed(2)]"))
    await pg.evaluate("QA.startBot('pek',{noise:1})"); await pg.wait_for_timeout(6000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500); await shot(pg, '2f_pause')
    log('pause-knapper', [x['l'] for x in await buttons(pg)], 'lydscene', await J(pg, "W.sfx.scene"))
    await pg.evaluate("QA.stopBot()")
    await tapl(pg, 'AVSLUTT LØPET', 900); await shot(pg, '2f_avslutt')
    log('etter AVSLUTT: scr', await scr(pg), 'knapper', [x['l'] for x in await buttons(pg)], 'player.veh', await J(pg, "!!W.player.veh"), 'racers', await J(pg, "(W.racers||[]).length"), 'raceMode', await J(pg, "!!W.raceMode"), 'lyd', await J(pg, "W.sfx.scene"))
    await pg.wait_for_timeout(2500); log('2,5 s senere: scr', await scr(pg), 'lyd', await J(pg, "W.sfx.scene"), 'sfx', await J(pg, "QA.sfx"))
    # start på nytt
    await pg.evaluate("W.raceUI.startRace({t:'sentrum',type:'bane',laps:1,opp:5,time:'skumring',quick:true})"); await pg.wait_for_timeout(5000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    await tapl(pg, 'START PÅ NYTT', 1200); log('etter START PÅ NYTT', await J(pg, "[W.raceUI.scr,W.race.state,+W.race.raceT.toFixed(1),(W.racers||[]).length]"))
    await pg.wait_for_timeout(4000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    await tapl(pg, 'TILBAKESTILL BILEN', 800); log('etter TILBAKESTILL', await J(pg, "[W.raceUI.scr,W.race.state]"))
    # vinn med AI-styrt spillerbil for å se pallen
    await pg.evaluate("(()=>{const v=W.player.veh;v.driver='ai';if(v.racer)v.racer.aiOn=true;v.powerMul=1.6})()")
    for i in range(160):
        if await scr(pg) == 'results': break
        await pg.wait_for_timeout(500)
    await pg.wait_for_timeout(800); await shot(pg, '2f_res'); log('res', await J(pg, "W.race.result&&{place:W.race.result.place,prize:W.race.result.prize}"), [x['l'] for x in await buttons(pg)])
    await issues(pg, 'resultat')
    if await tapl(pg, 'VIS PALLEN', 300):
        for i in range(4):
            await pg.wait_for_timeout(900); await shot(pg, f'2f_pall{i}')
        await issues(pg, 'pall'); log('pall-knapper', [x['l'] for x in await buttons(pg)])
        await tapl(pg, 'FORTSETT', 900)
    log('etter pall scr', await scr(pg))
    if await scr(pg) != 'main': await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
    await tapl(pg, 'GARASJE', 1200); await shot(pg, '2f_garasje'); await issues(pg, 'garasje')
    await tapl(pg, 'TRIMMING', 700); await shot(pg, '2f_trim'); await issues(pg, 'trim')
    await tapl(pg, 'LAKK', 700); await shot(pg, '2f_lakk'); await issues(pg, 'lakk')
    log('QA-feil', await J(pg, "QA.errs"))
