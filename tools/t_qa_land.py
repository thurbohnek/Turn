# QA: liggende skjerm 844x390. Hurtigløp-meny, løp med knappe-bot (GASS/BREMS/NITRO + tommel), resultater, innstillinger, garasje.
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG = os.environ.get('QA_TAG', 'l')
MODE = os.environ.get('QA_MODE', 'knapp')

async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
    await inject(pg)
    await shot(pg, f'{TAG}_00_tittel')
    await pg.touchscreen.tap(422, 200); await pg.wait_for_timeout(1200); await pg.evaluate("QA.wrapSfx()")
    await shot(pg, f'{TAG}_01_hoved'); await issues(pg, 'hoved')
    await tap(pg, 'INNSTILLINGER', 900); await shot(pg, f'{TAG}_02_innst'); await issues(pg, 'innst')
    log('innst-knapper', [b['l'] for b in await buttons(pg)])
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    await tap(pg, 'GARASJE', 1200); await shot(pg, f'{TAG}_03_garasje'); await issues(pg, 'garasje')
    await tap(pg, 'TRIMMING', 600); await shot(pg, f'{TAG}_03b_trim'); await issues(pg, 'trim')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
    await tap(pg, 'HURTIGLØP', 900); await shot(pg, f'{TAG}_04_hurtig'); await issues(pg, 'hurtig')
    log('hurtig-knapper', [b['l'] for b in await buttons(pg)])
    await tap(pg, '›', 400)  # Broløkka (natt)
    await tap(pg, 'Bane', 300)
    await shot(pg, f'{TAG}_05_hurtig2'); await issues(pg, 'hurtig2')
    log('valgt', await J(pg, "W.raceUI.sel"))
    await tap(pg, 'START LØPET', 300)
    await pg.wait_for_timeout(900)
    log('bane', await J(pg, "[W.track&&W.track.name,W.track&&W.track.time,W.track&&W.track.laps,W.race.racers.length]"))
    await pg.evaluate(f"QA.startBot('{MODE}',{{noise:1.0}})")
    t0 = time.time(); k = 0; samples = []
    while time.time() - t0 < 360:
        s = await J(pg, "QA.sample()"); samples.append(s)
        if s['scr'] in ('results', 'podium'): break
        if k < 10 and time.time() - t0 > 3 + k * 5:
            await shot(pg, f'{TAG}_lop_{k}'); k += 1
            if k == 4: await issues(pg, 'HUD')
        await pg.wait_for_timeout(1000)
    log('botstats', await J(pg, "QA.bot&&QA.bot.stats")); log('utvalg', samples[::6])
    log('ev', await J(pg, "QA.ev")); log('sfx', await J(pg, "QA.sfx")); log('slowmo', await J(pg, "QA.slow||[]"))
    log('fps', await J(pg, "QA.ftStats(4000)"))
    await pg.evaluate("QA.stopBot()")
    await wait_scr(pg, ('results',), 40); await pg.wait_for_timeout(1500)
    await shot(pg, f'{TAG}_06_res'); await issues(pg, 'resultat')
    log('res', await J(pg, "{place:W.race.result&&W.race.result.place,prize:W.race.result&&W.race.result.prize,money:W.raceUI.save.money}"))
    log('res-knapper', [b['l'] for b in await buttons(pg)])
    if await tap(pg, 'VIS PALLEN', 2500):
        await shot(pg, f'{TAG}_07_pall'); await issues(pg, 'pall')
    log('QA-feil', await J(pg, "QA.errs"))
    open(f'shots/qa_{TAG}_log.txt', 'w').write('\n'.join(LOG))
