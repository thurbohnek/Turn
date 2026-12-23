# QA-2 (kopi av t_qa_career.py med robust tittel-trykk, pause/fortsett/avslutt og karrieresteg 2). QA: ny spiller, karriere i sanntid med pek-og-kjør-bot. Bruk: test.py index.html tools/t_qa_career.py 390 780 [env QA_TAG, QA_MODE]
import sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from qa_lib import *
TAG = os.environ.get('QA_TAG', 'p')
MODE = os.environ.get('QA_MODE', 'pek')

async def race_watch(pg, name, maxs=300, shots_every=4, nshots=8):
    t0 = time.time(); k = 0; samples = []
    while time.time() - t0 < maxs:
        s = await J(pg, "QA.sample()")
        samples.append(s)
        if s['scr'] in ('results', 'podium') or s['st'] in ('done',):
            break
        el = time.time() - t0
        if k < nshots and el > 2 + k * shots_every:
            await shot(pg, f'{TAG}_{name}_{k}'); k += 1
            if k == 3:
                await issues(pg, name + ' HUD')
        await pg.wait_for_timeout(1000)
    st = await J(pg, "QA.bot&&QA.bot.stats")
    log(f'[{name}] tid {time.time()-t0:.0f}s, botstats', st)
    log(f'[{name}] utvalg', samples[::5][:30])
    return samples

async def run(pg):
    await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
    await inject(pg)
    await shot(pg, f'{TAG}_00_tittel')
    for _ in range(20):
        await pg.touchscreen.tap(195, 300); await pg.wait_for_timeout(400)
        if await scr(pg) == 'main': break
    await pg.wait_for_timeout(600)
    await pg.evaluate("QA.wrapSfx()")
    log('scr', await scr(pg)); await shot(pg, f'{TAG}_01_hoved'); await issues(pg, 'hovedmeny')
    log('knapper', [b['l'] for b in await buttons(pg)])
    await tap(pg, 'KARRIERE', 900); await shot(pg, f'{TAG}_02_karriere'); await issues(pg, 'karriere')
    bl = await buttons(pg); log('karriere-knapper', [b['l'] for b in bl])
    # første løp: den første knappen som ikke er tilbake/klasse
    ev = [b for b in bl if 'Sentrum' in b['l'] or 'SENTRUM' in b['l'].upper()]
    target = ev[0] if ev else bl[min(len(bl)-1, 1)]
    await pg.touchscreen.tap(target['x'] + target['w']/2, target['y'] + target['h']/2)
    await pg.wait_for_timeout(300); await shot(pg, f'{TAG}_03_laster')
    await pg.wait_for_timeout(700)
    log('scr etter start', await scr(pg), await J(pg, "W.race.state"))
    await pg.evaluate(f"QA.startBot('{MODE}',{{noise:1.2}})")
    for i, w in enumerate([400, 900, 1200, 1000]):
        await pg.wait_for_timeout(w); await shot(pg, f'{TAG}_04_intro{i}')
    log('state', await J(pg, "[W.race.state,W.race.stT]"))
    await pg.wait_for_timeout(8000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(700)
    log('PAUSE scr', await scr(pg), 'paused', await J(pg, "W.race.paused"), 'knapper', [b['l'] for b in await buttons(pg)]); await shot(pg, f'{TAG}_pause'); await issues(pg, 'pause')
    p0 = await J(pg, "[W.race.raceT,W.player.veh.x,W.player.veh.y]"); await pg.wait_for_timeout(1500); p1 = await J(pg, "[W.race.raceT,W.player.veh.x,W.player.veh.y]")
    log('i pause: raceT/x/y før-etter 1,5 s', p0, p1)
    b = await J(pg, "QA.find('FORTSETT')") or await J(pg, "QA.find('FORTSETT LØPET')")
    if b: await pg.touchscreen.tap(b['x'], b['y'])
    else: await pg.keyboard.press('Escape')
    await pg.wait_for_timeout(600); log('etter fortsett scr', await scr(pg), await J(pg, "[W.race.state,W.race.paused]"))
    await race_watch(pg, 'lop1', maxs=330)
    log('ev', await J(pg, "QA.ev")); log('sfx', await J(pg, "QA.sfx")); log('slowmo-kall', await J(pg, "(QA.slow||[]).length"), await J(pg, "(QA.slow||[]).slice(0,30)"))
    log('fps', await J(pg, "QA.ftStats(3000)"))
    await pg.evaluate("QA.stopBot()")
    s = await wait_scr(pg, ('results',), 60)
    await pg.wait_for_timeout(1500)
    await shot(pg, f'{TAG}_05_resultat'); await issues(pg, 'resultat')
    log('resultat', await J(pg, "{place:W.race.result&&W.race.result.place,prize:W.race.result&&W.race.result.prize,money:W.raceUI.save.money,career:W.raceUI.save.career}"))
    log('res-knapper', [b['l'] for b in await buttons(pg)])
    if await tap(pg, 'VIS PALLEN', 600):
        for i in range(3):
            await pg.wait_for_timeout(1500); await shot(pg, f'{TAG}_06_pall{i}')
        await issues(pg, 'pall'); log('pall-knapper', [b['l'] for b in await buttons(pg)])
        await tap(pg, 'FORTSETT', 900)
    else:
        bl = await buttons(pg); await tap(pg, bl[-1]['l'].split(' | ')[0], 900)
    log('etter pall scr', await scr(pg)); await shot(pg, f'{TAG}_07_etter')
    # garasje
    if await scr(pg) != 'main':
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
    await tap(pg, 'GARASJE', 1200); await shot(pg, f'{TAG}_08_garasje'); await issues(pg, 'garasje')
    log('garasje-knapper', [b['l'] for b in await buttons(pg)])
    log('penger', await J(pg, "W.raceUI.save.money"))
    for lab in ['TRIM', 'TRIMMING', 'OPPGRADER']:
        if await J(pg, f"QA.find({json.dumps(lab)})"):
            await tap(pg, lab, 900); break
    await shot(pg, f'{TAG}_09_trim'); await issues(pg, 'trim'); bl = await buttons(pg); log('trim-knapper', [b['l'] for b in bl])
    m0 = await J(pg, "W.raceUI.save.money")
    buy = [b for b in bl if 'kr' in b['l'] and 'MAKS' not in b['l'].upper()]
    if buy:
        await pg.touchscreen.tap(buy[0]['x'] + buy[0]['w']/2, buy[0]['y'] + buy[0]['h']/2); await pg.wait_for_timeout(800)
        log('kjøpte?', buy[0]['l'], m0, '->', await J(pg, "W.raceUI.save.money"), await J(pg, "W.raceUI.save.owned"))
        await shot(pg, f'{TAG}_10_kjopt')
    for lab in ['LAKK']:
        if await tap(pg, lab, 900):
            await shot(pg, f'{TAG}_11_lakk'); await issues(pg, 'lakk')
    for lab in ['BILER', 'BIL']:
        if await J(pg, f"QA.find({json.dumps(lab)})"):
            await tap(pg, lab, 900); break
    await shot(pg, f'{TAG}_12_biler'); log('bil-knapper', [b['l'] for b in await buttons(pg)])
    # neste løp
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
    await tap(pg, 'KARRIERE', 900); await shot(pg, f'{TAG}_13_karriere2')
    bl = await buttons(pg); log('karriere2', [b['l'] for b in bl])
    ev = [b for b in bl if 'Villa' in b['l']]
    if ev:
        await pg.touchscreen.tap(ev[0]['x'] + ev[0]['w']/2, ev[0]['y'] + ev[0]['h']/2); await pg.wait_for_timeout(1000)
        log('løp 2 scr', await scr(pg), await J(pg, "W.track&&W.track.name"))
        await shot(pg, f'{TAG}_14_lop2')
        await pg.wait_for_timeout(5000)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
        bl = await buttons(pg); log('pause 2 knapper', [b['l'] for b in bl])
        q = [b for b in bl if 'AVSLUTT' in b['l'].upper() or 'GI OPP' in b['l'].upper() or 'MENY' in b['l'].upper()]
        if q:
            await pg.touchscreen.tap(q[0]['x'] + q[0]['w']/2, q[0]['y'] + q[0]['h']/2); await pg.wait_for_timeout(1200)
            bl = await buttons(pg); log('etter avslutt scr', await scr(pg), [b['l'] for b in bl]); await shot(pg, f'{TAG}_15_avslutt')
            c = [b for b in bl if 'JA' in b['l'].upper() or 'AVSLUTT' in b['l'].upper()]
            if c and await scr(pg) not in ('main', 'career'):
                await pg.touchscreen.tap(c[0]['x'] + c[0]['w']/2, c[0]['y'] + c[0]['h']/2); await pg.wait_for_timeout(1200)
                log('etter bekreft scr', await scr(pg))
            log('etter avslutt: player.veh', await J(pg, "!!W.player.veh"), 'racers', await J(pg, "(W.racers||[]).length"), 'save', await J(pg, "W.raceUI.save.career"))
    log('QA-feil', await J(pg, "QA.errs"))
    open(f'shots/qa_{TAG}_career_log.txt', 'w').write('\n'.join(LOG))
