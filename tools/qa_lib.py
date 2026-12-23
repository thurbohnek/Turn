import json, os, time
HELP = open(os.path.join(os.path.dirname(__file__), 'qa_help.js')).read()
LOG = []

def log(*a):
    s = ' '.join(str(x) for x in a)
    print(s, flush=True)
    LOG.append(s)

async def inject(pg):
    await pg.evaluate(HELP)

async def J(pg, expr):
    return json.loads(await pg.evaluate(f"JSON.stringify({expr})"))

async def shot(pg, name):
    await pg.screenshot(path=f'shots/qa_{name}.png')

async def buttons(pg):
    return await J(pg, "QA.btns()")

async def issues(pg, where):
    iss = await J(pg, "QA.textIssues()")
    if iss:
        log(f'[TEKST {where}]', '; '.join(iss[:12]))
    return iss

async def tap(pg, label, wait=500, touch=True):
    b = await J(pg, f"QA.find({json.dumps(label)})")
    if not b:
        bl = await buttons(pg)
        log(f'!! fant ikke knapp «{label}». Knapper:', [x['l'] for x in bl])
        return False
    if touch:
        await pg.touchscreen.tap(b['x'], b['y'])
    else:
        await pg.mouse.click(b['x'], b['y'])
    await pg.wait_for_timeout(wait)
    return b

async def scr(pg):
    return await pg.evaluate("W.raceUI.scr")

async def wait_scr(pg, want, timeout=240, every=None, cb=None):
    t0 = time.time(); n = 0
    while time.time() - t0 < timeout:
        s = await scr(pg)
        if s in want:
            return s
        await pg.wait_for_timeout(1000)
        n += 1
        if cb and every and n % every == 0:
            await cb(n)
    return await scr(pg)

async def sim(pg, n, dt=1/30):
    await pg.evaluate(f"(()=>{{for(let i=0;i<{n};i++){{E.rt+={dt};if(QA.bot)QA.botStep();GAME.update({dt}*E.ts,{dt})}}}})()")
